import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { approver, planRecord } from '../../../test/fixtures';
import { LanguageProvider } from '../../i18n/LanguageProvider';
import { repository } from '../../services';
import { hasUnsavedChanges } from '../../unsaved/leaveGuard';
import { DecisionPanel, type DecisionOutcome } from './DecisionPanel';

const plan = planRecord('submitted', { id: 'plan-decision' });

function renderPanel(onOutcome: (outcome: DecisionOutcome) => void = vi.fn()) {
  return render(
    <LanguageProvider>
      <DecisionPanel person={approver} plan={plan} onOutcome={onOutcome} />
    </LanguageProvider>,
  );
}

const reasonField = () => screen.getByLabelText('Reason for returning');
const counter = () => screen.getByTestId('reason-counter');

describe('DecisionPanel', () => {
  beforeEach(async () => {
    localStorage.clear();
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US']);
    await repository.create(plan);
  });

  it('S-18 #1: Return opens a reason field with a live counter of trimmed code points', async () => {
    const user = userEvent.setup();
    renderPanel();
    await user.click(screen.getByRole('button', { name: 'Return' }));
    expect(reasonField()).toHaveFocus();
    expect(counter()).toHaveTextContent('0 / 500');
    await user.type(reasonField(), '  مرحبا  ');
    expect(counter()).toHaveTextContent('5 / 500');
  });

  it('S-18 #3: a reason of 9 characters is refused with its message, and nothing is sent', async () => {
    const user = userEvent.setup();
    const onOutcome = vi.fn();
    renderPanel(onOutcome);
    await user.click(screen.getByRole('button', { name: 'Return' }));
    await user.type(reasonField(), '123456789');
    await user.click(screen.getByRole('button', { name: 'Return plan' }));
    expect(screen.getByText('Reason must be 10 to 500 characters.')).toBeInTheDocument();
    expect(reasonField()).toHaveAttribute('aria-invalid', 'true');
    expect(reasonField()).toHaveFocus();
    expect(onOutcome).not.toHaveBeenCalled();
  });

  it('S-18 #5, #7: a typed reason blocks leaving; Cancel discards it and focus returns to Return', async () => {
    const user = userEvent.setup();
    renderPanel();
    await user.click(screen.getByRole('button', { name: 'Return' }));
    expect(hasUnsavedChanges()).toBe(false);
    await user.type(reasonField(), 'Half-typed');
    await waitFor(() => {
      expect(hasUnsavedChanges()).toBe(true);
    });
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByLabelText('Reason for returning')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Return' })).toHaveFocus();
    expect(hasUnsavedChanges()).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Return' }));
    expect(reasonField()).toHaveValue('');
  });

  it('S-18 #2: a valid reason returns the plan with that reason', async () => {
    const user = userEvent.setup();
    const onOutcome = vi.fn();
    renderPanel(onOutcome);
    await user.click(screen.getByRole('button', { name: 'Return' }));
    await user.type(reasonField(), '  0123456789  ');
    await user.click(screen.getByRole('button', { name: 'Return plan' }));
    await waitFor(() => {
      expect(onOutcome).toHaveBeenCalledOnce();
    });
    const outcome = onOutcome.mock.calls[0]?.[0] as DecisionOutcome;
    expect(outcome.kind).toBe('decided');
    if (outcome.kind === 'decided') {
      expect(outcome.message).toBe('planReturned');
      expect(outcome.plan.status).toBe('returned');
      expect(outcome.plan.history.at(-1)).toMatchObject({ action: 'returned', reason: '0123456789', actorId: approver.id });
    }
  });

  it('S-18 #6: a plan that stopped being Submitted after it was opened is not returned', async () => {
    const user = userEvent.setup();
    const onOutcome = vi.fn();
    renderPanel(onOutcome);
    await repository.update({ ...plan, status: 'approved' }, plan.version);
    await user.click(screen.getByRole('button', { name: 'Return' }));
    await user.type(reasonField(), 'A long enough reason');
    await user.click(screen.getByRole('button', { name: 'Return plan' }));
    await waitFor(() => {
      expect(onOutcome).toHaveBeenCalledWith({ kind: 'failed', message: 'noLongerWaiting' });
    });
    expect(reasonField()).toHaveValue('A long enough reason');
  });
});

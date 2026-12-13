import { useId, type Ref } from 'react';

export type FieldKind = 'text' | 'whole' | 'amount' | 'date';

interface FieldProps {
  id: string;
  label: string;
  value: string;
  kind: FieldKind;
  /** The message to show, or null. Shown next to the field and linked to it (A.3 #2, GR-4 #4). */
  message: string | null;
  onChange: (value: string) => void;
  onBlur: () => void;
  inputRef?: Ref<HTMLInputElement>;
}

/**
 * A labelled text input. Number fields are text inputs too, so they accept Arabic-Indic digits and
 * separators (A.3 #1); they read left to right (A.6 #5). User text keeps its own direction.
 */
export function Field({ id, label, value, kind, message, onChange, onBlur, inputRef }: FieldProps) {
  const messageId = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        ref={inputRef}
        id={id}
        type={kind === 'date' ? 'date' : 'text'}
        value={value}
        dir={kind === 'text' ? 'auto' : kind === 'date' ? undefined : 'ltr'}
        inputMode={kind === 'whole' ? 'numeric' : kind === 'amount' ? 'decimal' : undefined}
        autoComplete="off"
        aria-invalid={message !== null}
        aria-describedby={message === null ? undefined : messageId}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        onBlur={onBlur}
      />
      {message !== null && (
        <p id={messageId} className="field__message">
          {message}
        </p>
      )}
    </div>
  );
}

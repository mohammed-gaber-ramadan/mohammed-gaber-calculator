// The app's one repository, plan service and session store. Screens reach storage only through these,
// so a backend adapter can replace the localStorage one here (S-23).
import { createLocalStorageRepository, createSessionStore } from '../data';
import { createPlanService } from '../workflow';

export const repository = createLocalStorageRepository();

export const planService = createPlanService({
  repository,
  now: () => new Date(),
  newId: () => crypto.randomUUID(),
});

export const sessionStore = createSessionStore();

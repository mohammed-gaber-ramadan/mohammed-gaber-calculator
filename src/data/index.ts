// Data layer: the localStorage adapter for the PlanRepository interface, sample data (DR-1, DR-2)
// and the demo people (A.5). Imports only the domain, where the PlanRepository interface is defined
// so that the workflow layer can use it without importing this layer.
export type { PlanRepository, PlanList, RepositoryError, RepositoryResult, StorageProblem } from '../domain';
export * from './demoPeople';
export * from './sampleData';
export * from './parsePlanRecord';
export * from './localStorageRepository';
export * from './sessionStore';

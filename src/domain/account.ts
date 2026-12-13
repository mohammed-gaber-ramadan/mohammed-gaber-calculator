// A demo sign-in account (Appendix A.5 #1). A type only: the public demo values live in the data layer.
import type { Person } from './planRecord';

export interface DemoAccount {
  email: string;
  password: string;
  person: Person;
}

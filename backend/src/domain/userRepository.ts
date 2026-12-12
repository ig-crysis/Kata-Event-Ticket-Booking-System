import type { User } from './user';

export type NewUser = Omit<User, 'id'>;

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  create(user: NewUser): Promise<User>;
}

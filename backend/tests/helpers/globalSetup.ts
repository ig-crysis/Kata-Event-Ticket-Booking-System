import { migrateTestDatabase } from './migrateTestDatabase';

export default function globalSetup(): void {
  migrateTestDatabase();
}

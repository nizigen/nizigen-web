export type MigrationPlan = {
  fromVersion: number;
  toVersion: number;
  description: string;
};

export const BASELINE_SCHEMA_VERSION = 1;

export const MIGRATION_PLANS: MigrationPlan[] = [
  {
    fromVersion: 0,
    toVersion: 1,
    description: "Initialize owner-scoped entities and module-specific metadata contracts."
  }
];

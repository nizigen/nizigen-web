export type OwnerContext = {
  ownerUserId: string;
};

export type OwnerScopedRepository<T extends { id: string; ownerUserId: string }> = {
  list(ctx: OwnerContext): Promise<T[]>;
  getById(id: string, ctx: OwnerContext): Promise<T | null>;
  upsert(entity: T, ctx: OwnerContext): Promise<T>;
  remove(id: string, ctx: OwnerContext): Promise<void>;
};

import { assertOwner } from "@/security/owner-scope";
import { getLocalValue, setLocalValue } from "@/storage/local/local-store";
import { OwnerContext, OwnerScopedRepository } from "@/repositories/types";

export class InMemoryOwnerRepository<T extends { id: string; ownerUserId: string }>
  implements OwnerScopedRepository<T>
{
  private readonly key: string;

  constructor(key: string) {
    this.key = key;
  }

  async list(ctx: OwnerContext): Promise<T[]> {
    const rows = getLocalValue<T[]>(this.key, []);
    return rows.filter((row) => row.ownerUserId === ctx.ownerUserId);
  }

  async getById(id: string, ctx: OwnerContext): Promise<T | null> {
    const rows = getLocalValue<T[]>(this.key, []);
    const row = rows.find((item) => item.id === id);
    if (!row) {
      return null;
    }
    assertOwner(row.ownerUserId, ctx.ownerUserId);
    return row;
  }

  async upsert(entity: T, ctx: OwnerContext): Promise<T> {
    assertOwner(entity.ownerUserId, ctx.ownerUserId);
    const rows = getLocalValue<T[]>(this.key, []);
    const index = rows.findIndex((row) => row.id === entity.id);

    if (index >= 0) {
      rows[index] = entity;
    } else {
      rows.push(entity);
    }

    setLocalValue(this.key, rows);
    return entity;
  }

  async remove(id: string, ctx: OwnerContext): Promise<void> {
    const rows = getLocalValue<T[]>(this.key, []);
    const row = rows.find((item) => item.id === id);
    if (!row) {
      return;
    }

    assertOwner(row.ownerUserId, ctx.ownerUserId);
    setLocalValue(
      this.key,
      rows.filter((item) => item.id !== id)
    );
  }
}

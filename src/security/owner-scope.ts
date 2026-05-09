export function assertOwner(ownerUserId: string, contextOwnerUserId: string): void {
  if (ownerUserId !== contextOwnerUserId) {
    throw new Error("FORBIDDEN_OWNER_SCOPE");
  }
}

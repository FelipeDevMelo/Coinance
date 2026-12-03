// Bank sync is restricted to ONE user: the owner of the Pluggy credentials
// (personal use). Fails closed — without the secret, nobody can sync.
// Set it with: supabase secrets set PLUGGY_OWNER_USER_ID=<auth user id>

export function pluggyOwnerId(): string | null {
  return Deno.env.get("PLUGGY_OWNER_USER_ID")?.trim() || null;
}

export function isPluggyOwner(userId: string): boolean {
  return pluggyOwnerId() === userId;
}

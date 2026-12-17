export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const ownerId = process.env.LIFE_OS_OWNER_ID?.toLowerCase();

  if (!url || !key || !ownerId || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(ownerId)) {
    return null;
  }

  return { url, key, ownerId };
}

export const sessionCookieOptions = { httpOnly: true };

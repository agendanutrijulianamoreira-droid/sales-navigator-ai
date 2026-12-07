interface ClaimsClient {
  auth: {
    getClaims: (token: string) => Promise<{
      data: { claims?: { sub?: string; role?: string } } | null;
      error: unknown;
    }>;
  };
}

export async function authenticatedUserId(request: Request, client: ClaimsClient): Promise<string | null> {
  const header = request.headers.get("Authorization");
  if (!header?.startsWith("Bearer ") || !header.slice(7).trim()) return null;
  try {
    const { data, error } = await client.auth.getClaims(header.slice(7));
    if (error || data?.claims?.role !== "authenticated" || !data.claims.sub) return null;
    return data.claims.sub;
  } catch {
    return null;
  }
}
export type HeaderSearchResult = {
  id: string;
  title: string;
  subtitle: string;
  kind: string;
  href: string;
};

export function normalizeSearchText(value: unknown): string {
  return String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function matchesSearchQuery(query: string, fields: unknown[]): boolean {
  const tokens = normalizeSearchText(query).split(' ').filter(Boolean);
  if (tokens.length === 0) return false;
  const haystack = fields.map(normalizeSearchText).filter(Boolean).join(' ');
  return tokens.every((token) => haystack.includes(token));
}

export function mapOrganizationResults(data: unknown, kind: string): HeaderSearchResult[] {
  const list: any[] = Array.isArray(data)
    ? data
    : Array.isArray((data as any)?.organizations)
      ? (data as any).organizations
      : [];
  const byId = new Map<string, HeaderSearchResult>();

  for (const entry of list) {
    const organization = entry?.organization ?? entry;
    const id = String(organization?.id ?? '');
    const title = String(organization?.name ?? '').trim();
    if (!id || !title || byId.has(id)) continue;
    byId.set(id, {
      id,
      title,
      subtitle: String(organization?.slug ?? entry?.role ?? ''),
      kind,
      href: '/settings',
    });
  }

  return Array.from(byId.values());
}

export function filterHeaderSearchResults(
  results: HeaderSearchResult[],
  query: string,
  limit = 10
): HeaderSearchResult[] {
  return results
    .filter((result) => matchesSearchQuery(query, [result.title, result.subtitle, result.kind, result.id]))
    .slice(0, limit);
}
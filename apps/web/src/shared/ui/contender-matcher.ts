const fold = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function matchesContender(
  query: string,
  title: string,
  person?: string,
): boolean {
  const terms = fold(query).trim().split(/\s+/);
  const searchable = fold(`${title} ${person ?? ""}`);
  return terms.every((term) => searchable.includes(term));
}

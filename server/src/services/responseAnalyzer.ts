export function getType(value: unknown) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

export function analyzeResponse(response: Record<string, unknown>) {
  const fields = new Map<string, ReturnType<typeof getType>[]>();

  function visit(value: unknown, path: string) {
    const type = getType(value);
    const types = fields.get(path) ?? [];
    if (!types.includes(type)) types.push(type);
    fields.set(path, types);

    if (Array.isArray(value)) {
      for (const item of value) {
        visit(item, `${path}[*]`);
      }
      return;
    }

    if (value === null || typeof value !== 'object') return;

    for (const [field, child] of Object.entries(value)) {
      visit(child, `${path}.${field}`);
    }
  }

  for (const [field, value] of Object.entries(response)) {
    visit(value, field);
  }

  return Object.fromEntries(fields);
}

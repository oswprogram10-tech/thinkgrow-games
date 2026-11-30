// The educational exhibits (exhibition rooms): each is its own model, so each has its own script,
// props/exhibits/<model short id>.mjs, exporting `default async function make(row)` like any prop.
export default async function make(row) {
  const mod = await import(new URL('./exhibits/' + row.short + '.mjs', import.meta.url));
  return mod.default(row);
}

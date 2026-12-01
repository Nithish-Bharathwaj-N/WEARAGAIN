import type { Routine } from "./routine";
export type Fields = Record<string, unknown>;
export function settings(r: Routine): Fields {
  const out: Fields = {};
  for (const section of ["weekly", "exceptions", "votes"] as const)
    for (const [k, v] of Object.entries(r[section] ?? {}))
      out[section + ":" + k] = v;
  return out;
}
export function changes(a: Fields, b: Fields): Fields {
  const out: Fields = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)]))
    if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) out[k] = b[k] ?? null;
  return out;
}
export function applySettings(current: Routine, fields: Fields): Routine {
  const merged: Routine = { ...current, weekly: {}, exceptions: {}, votes: {} };
  for (const [key, value] of Object.entries(fields)) {
    const pos = key.indexOf(":");
    const section = key.slice(0, pos);
    const id = key.slice(pos + 1);
    if (
      value &&
      id &&
      (section === "weekly" || section === "exceptions" || section === "votes")
    )
      Object.assign(merged[section]!, { [id]: value });
  }
  return merged;
}

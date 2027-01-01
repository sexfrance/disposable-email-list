// What the daily job decides, without the network, so that the tests can reach all of it.

const NAME = /^(?=.{3,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+([a-z]{2,63}|xn--[a-z0-9-]{1,59})$/;

/** The names in a text file, one per line. Comments and anything that is no domain are left out. */
export function namesIn(text) {
  const out = new Set();
  for (const line of text.split(/\r?\n/)) {
    const s = line.replace(/#.*/, "").trim().toLowerCase().replace(/^\*?\.|\.$/g, "");
    if (!s || s.startsWith("//")) continue;
    let name = s;
    if (/[^\x20-\x7e]/.test(s)) try { name = new URL(`http://${s}`).hostname; } catch { continue; }
    if (NAME.test(name)) out.add(name);
  }
  return out;
}

/** mail.trash.example gives trash.example and example. */
export function* parentsOf(name) {
  for (let i = name.indexOf("."); i > 0; i = name.indexOf(".", i + 1)) yield name.slice(i + 1);
}

/** The public suffix list as a test: co.uk and github.io are places where anyone can have a name. */
export function suffixes(text) {
  const plain = new Set(), any = new Set(), not = new Set();
  for (const line of text.split(/\r?\n/)) {
    const rule = line.trim().split(/\s/)[0].toLowerCase();
    if (!rule || rule.startsWith("//")) continue;
    if (rule.startsWith("!")) not.add(rule.slice(1));
    else if (rule.startsWith("*.")) any.add(rule.slice(2));
    else plain.add(rule);
  }
  return (name) => !not.has(name) && (plain.has(name) || any.has(name.slice(name.indexOf(".") + 1)));
}

/**
 * All sources together, without what may never be on the list. Listing a name
 * lists everything under it, so a name above an allowed one goes as well.
 */
export function merge(sources, { allow, removed, isSuffix }) {
  const above = new Set([...allow].flatMap((name) => [...parentsOf(name)]));
  const out = new Set(), left = { allowed: 0, removed: 0, suffix: 0 };
  for (const name of new Set(sources.flatMap((s) => [...s]))) {
    const chain = [name, ...parentsOf(name)];
    if (above.has(name) || chain.some((n) => allow.has(n))) left.allowed++;
    else if (chain.some((n) => removed.has(n))) left.removed++;
    else if (isSuffix(name)) left.suffix++;
    else out.add(name);
  }
  return { names: out, left };
}

/**
 * Today's list from yesterday's and from what DNS said about each name:
 * true (has a mail server), false (has none) or undefined (no clear answer).
 * Without an answer a name stays as it was, and a new one waits for tomorrow.
 */
export function next(before, names, answers, today) {
  const was = new Set(before.working), working = [], stopped = {};
  for (const name of [...names].sort()) {
    const known = was.has(name) || Object.hasOwn(before.stopped, name);
    const now = answers.get(name) ?? (known ? was.has(name) : undefined);
    if (now === undefined) continue;
    if (now) working.push(name);
    else stopped[name] = was.has(name) ? before.checked : before.stopped[name] ?? null;
  }
  return { checked: today, working, stopped };
}

export const all = (list) => [...list.working, ...Object.keys(list.stopped)].sort();

/** What changed. `why` is set when it is too much for one day to be true. */
export function compare(before, after, limit = 0.05) {
  const a = new Set(all(before)), b = new Set(all(after));
  const added = [...b].filter((n) => !a.has(n)), gone = [...a].filter((n) => !b.has(n));
  const w = new Set(after.working), back = new Set(before.working);
  const stopped = before.working.filter((n) => b.has(n) && !w.has(n)).length;
  const share = (n, of) => `${((n / of) * 100).toFixed(1)}%`;
  let why = null;
  if (!b.size) why = "The new list is empty.";
  else if (a.size) {
    if (added.length > a.size * limit) why = `${added.length} domains are new, ${share(added.length, a.size)} of the list.`;
    else if (gone.length > a.size * limit) why = `${gone.length} domains are gone, ${share(gone.length, a.size)} of the list.`;
    else if (stopped > before.working.length * limit) why = `${stopped} domains lost their mail server, ${share(stopped, before.working.length)} of those that had one. That looks like a problem with DNS here.`;
  }
  const changed = !!(added.length || gone.length || stopped || after.working.some((n) => !back.has(n)));
  return { added, gone, stopped, changed, why };
}

/** 1.20270101.0 is the first version of that day. A second one, such as after a removal, needs its own number, because npm takes each only once. */
export function versionAfter(version, today) {
  const day = `1.${today.replaceAll("-", "")}.`;
  return day + (version.startsWith(day) ? Number(version.slice(day.length)) + 1 : 0);
}

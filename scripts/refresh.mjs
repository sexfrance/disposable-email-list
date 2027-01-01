// The daily job: fetches the sources, asks DNS about every domain and writes data/.
// Stops without writing anything when something looks wrong.
//   node scripts/refresh.mjs                 the daily run
//   node scripts/refresh.mjs --accept        also takes a change of more than 5%, after someone looked at it
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { Resolver } from "node:dns/promises";
import { all, compare, merge, namesIn, next, parentsOf, suffixes, versionAfter } from "./lib.mjs";

/**
 * Both have a licence that allows this (the texts are in NOTICE), and both look
 * at a domain before they list it. Bigger lists do not: when this one was made,
 * two of them held companies such as asics.com and a mail service for schools.
 */
const SOURCES = {
  "disposable-email-domains": "https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/HEAD/disposable_email_blocklist.conf",
  "fakefilter": "https://raw.githubusercontent.com/7c/fakefilter/HEAD/txt/data.txt",
};
const SUFFIXES = "https://publicsuffix.org/list/public_suffix_list.dat";
/** CyberTemp has the same owner as this list, and its domains stay off it (see the README). They are known by their mail server, and by the list CyberTemp publishes. */
const OURS = ["mail.cybertemp.xyz", "mail.vibeify.cc"];
const OUR_LIST = "https://api.cybertemp.xyz/getDomains";
/** Mailboxes that companies and families pay for. A domain that has them now was probably bought by somebody normal. */
const MAILBOXES = /(^|\.)(google|googlemail|outlook|icloud|messagingengine)\.com$|(^|\.)protonmail\.ch$/;

const root = new URL("../", import.meta.url), file = (p) => new URL(p, root), read = (p) => readFileSync(file(p), "utf8");
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function get(url) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": "disposable-email-list" }, signal: AbortSignal.timeout(60_000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.text();
    } catch (e) {
      if (i === 4) throw new Error(`${url} did not answer: ${e.message}`);
      await sleep(i * 10_000);
    }
  }
}

/** Runs `work` on every item, `width` at a time. */
async function each(items, width, work) {
  const it = items[Symbol.iterator]();
  await Promise.all(Array.from({ length: width }, async () => { for (const x of it) await work(x); }));
}

const resolvers = ["1.1.1.1", "8.8.8.8", "9.9.9.9"].map((s) => { const r = new Resolver({ timeout: 3000, tries: 2 }); r.setServers([s]); return r; });
/** The answer, [] when there surely is none, or undefined when nobody gave a clear one. */
async function ask(type, name) {
  for (const r of resolvers) try { return await r[type](name); } catch (e) { if (e.code === "ENOTFOUND" || e.code === "ENODATA") return []; }
}

/** Whether each name can receive mail: it names a mail server, and that server has an address. */
async function mailOf(names) {
  const ours = new Set();
  for (const host of OURS) {
    const ips = await ask("resolve4", host);
    if (!ips?.length) throw new Error(`${host} has no address, so its domains cannot be told apart.`);
    ips.forEach((ip) => ours.add(ip));
  }
  const mx = new Map(), hosts = new Map();
  await each(names, 300, async (n) => { mx.set(n, (await ask("resolveMx", n))?.map((m) => m.exchange.toLowerCase().replace(/\.$/, "")).filter(Boolean)); });
  await each(new Set([...mx.values()].flatMap((h) => h ?? [])), 300, async (h) => { const v4 = await ask("resolve4", h); hosts.set(h, v4?.length ? v4 : v4 && (await ask("resolve6", h))); });
  const answers = new Map(), own = new Set(), normal = new Set();
  for (const [n, servers] of mx) {
    if (!servers) continue;
    const at = servers.map((h) => hosts.get(h));
    if (at.some((ips) => ips?.some((ip) => ours.has(ip))) || /(^|\.)cybertemp\.(xyz|cfd)$/.test(n)) own.add(n);
    if (servers.some((h) => MAILBOXES.test(h))) normal.add(n);
    answers.set(n, at.some((ips) => ips?.length) || (at.some((ips) => !ips) ? undefined : false));
  }
  return { answers, own, normal };
}

async function main() {
  const today = new Date().toISOString().slice(0, 10), started = Date.now();
  // Without the published list, the mail servers still tell.
  const published = get(OUR_LIST).then((t) => new Set(JSON.parse(t))).catch((e) => { console.log(`::warning::${e.message}`); return new Set(); });
  const [psl, ...texts] = await Promise.all([get(SUFFIXES), ...Object.values(SOURCES).map(get)]);
  const lists = texts.map(namesIn);
  Object.keys(SOURCES).forEach((name, i) => { console.log(`${name}: ${lists[i].size} domains`); if (lists[i].size < 1000) throw new Error(`${name} has only ${lists[i].size} domains, so it is probably broken.`); });

  const { names, left } = merge(lists, { allow: namesIn(read("data/allow.txt")), removed: namesIn(read("data/removed.txt")), isSuffix: suffixes(psl) });
  console.log(`Left out: ${left.allowed} normal providers, ${left.removed} at their owner's request, ${left.suffix} public suffixes`);
  const { answers, own, normal } = await mailOf(names), known = await published;
  for (const n of names) if ([n, ...parentsOf(n)].some((p) => known.has(p))) own.add(n);
  for (const n of [...own, ...normal]) names.delete(n);
  console.log(`Left out: ${own.size} domains run by CyberTemp, ${normal.size} with normal mailboxes`);
  console.log(`No clear answer from DNS: ${[...names].filter((n) => answers.get(n) === undefined).length}`);

  const before = existsSync(file("data/domains.json")) ? JSON.parse(read("data/domains.json")) : { checked: null, working: [], stopped: {} };
  const after = next(before, names, answers, today), { added, gone, stopped, changed, why } = compare(before, after);
  const total = all(after).length;
  console.log(`${total} domains, ${after.working.length} of them can receive mail. ${added.length} new, ${gone.length} gone, ${stopped} stopped receiving mail. ${Math.round((Date.now() - started) / 1000)} seconds.`);
  if (why && !process.argv.includes("--accept")) throw new Error(`Stopped, and nothing was written. ${why}`);

  writeFileSync(file("data/domains.txt"), all(after).join("\n") + "\n");
  // One name on a line, so that a day's change is a few lines.
  const lines = (items) => (items.length ? `\n    ${items.join(",\n    ")}\n  ` : "");
  writeFileSync(file("data/domains.json"), `{\n  "checked": "${after.checked}",\n  "working": [${lines(after.working.map((n) => JSON.stringify(n)))}],\n  "stopped": {${lines(Object.entries(after.stopped).map(([n, d]) => `${JSON.stringify(n)}: ${JSON.stringify(d)}`))}}\n}\n`);
  if (!existsSync(file("data/log.csv"))) writeFileSync(file("data/log.csv"), "date,domains,working,added,gone,stopped\n");
  appendFileSync(file("data/log.csv"), [today, total, after.working.length, added.length, gone.length, stopped].join(",") + "\n");

  // Only a changed list gets a new version.
  if (changed) {
    const pkg = read("package.json"), version = versionAfter(JSON.parse(pkg).version, today);
    writeFileSync(file("package.json"), pkg.replace(/"version": "[^"]*"/, `"version": "${version}"`));
    console.log(`Version ${version}`);
  } else console.log("Nothing changed, so there is no new version.");
}

main().catch((e) => { console.error(`::error::${e.message}`); process.exitCode = 1; });

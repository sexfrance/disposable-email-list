// The list as it is now. This runs on every build, and nothing is published when it fails.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { check, isDisposable } from "../index.js";
import { all, namesIn, parentsOf } from "../scripts/lib.mjs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const list = JSON.parse(read("data/domains.json")), names = all(list), on = new Set(names);

test("no normal provider is on it, nor a name above or under one", () => {
  const allow = namesIn(read("data/allow.txt"));
  assert.ok(allow.size > 300);
  for (const must of ["gmail.com", "outlook.com", "hotmail.com", "yahoo.com", "icloud.com", "proton.me", "protonmail.com", "gmx.de", "duck.com", "privaterelay.appleid.com"]) assert.ok(allow.has(must), must);
  for (const name of allow) assert.equal(isDisposable(`ana@${name}`), false, name);
  for (const name of names) for (const n of parentsOf(name)) assert.ok(!allow.has(n), `${name} is under ${n}`);
});

test("domains whose owner asked are off it, and so are CyberTemp's", () => {
  for (const name of [...namesIn(read("data/removed.txt")), "cybertemp.xyz", "cybertemp.cfd", "vibeify.cc"]) assert.equal(isDisposable(name), false, name);
});

test("the ones everybody knows are on it", () => {
  for (const name of ["mailinator.com", "guerrillamail.com", "yopmail.com", "10minutemail.com", "temp-mail.org", "maildrop.cc"]) assert.equal(isDisposable(name), true, name);
});

test("text and JSON hold the same names, each once, in order", () => {
  assert.equal(read("data/domains.txt"), names.join("\n") + "\n");
  assert.equal(on.size, list.working.length + Object.keys(list.stopped).length);
  assert.deepEqual([...namesIn(read("data/domains.txt"))], names, "and every one is a real name");
  assert.ok(names.length > 5000 && list.working.length > names.length / 4);
});

test("every domain has a day that can be true", () => {
  assert.match(list.checked, /^\d{4}-\d\d-\d\d$/);
  for (const [name, day] of Object.entries(list.stopped)) assert.ok(day === null || (/^\d{4}-\d\d-\d\d$/.test(day) && day <= list.checked), name);
  assert.equal(check(list.working[0]).lastWorking, list.checked);
});

test("every source is credited", () => {
  for (const [, repo] of read("scripts/refresh.mjs").matchAll(/raw\.githubusercontent\.com\/([^/]+\/[^/]+)\//g)) for (const f of ["NOTICE", "README.md"]) assert.ok(read(f).includes(`github.com/${repo}`), `${repo} in ${f}`);
});

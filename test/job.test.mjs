// What the daily job decides, on small made-up lists.
import assert from "node:assert/strict";
import { test } from "node:test";
import { all, compare, merge, namesIn, next, suffixes, versionAfter } from "../scripts/lib.mjs";

const many = (n, tag = "d") => Array.from({ length: n }, (_, i) => `${tag}${i}.example`);
const list = (working, stopped = {}, checked = "2027-01-01") => ({ checked, working: [...working].sort(), stopped });

test("reads a source, whatever its style", () => {
  const text = "# title\r\n\r\n## a.example\nA.example\n b.example # note\n*.c.example\n.d.example\n// no\nbad_name.example\nlocalhost\n1.2.3.4\n<html>\nmünchen.example\n";
  assert.deepEqual([...namesIn(text)], ["a.example", "b.example", "c.example", "d.example", "xn--mnchen-3ya.example"]);
});

test("normal providers, removed names and public suffixes never get in", () => {
  const isSuffix = suffixes("// x\ncom\nco.uk\n*.ck\n!www.ck\ngithub.io\n");
  const { names, left } = merge([new Set(["gmail.com", "x.gmail.com", "appleid.com", "asked.example", "sub.asked.example", "co.uk", "a.ck", "www.ck", "github.io", "me.github.io", "bad.example"]), new Set(["bad.example"])],
    { allow: new Set(["gmail.com", "privaterelay.appleid.com"]), removed: new Set(["asked.example"]), isSuffix });
  assert.deepEqual([...names].sort(), ["bad.example", "me.github.io", "www.ck"]);
  assert.deepEqual(left, { allowed: 3, removed: 2, suffix: 3 });
});

test("the last working day stays, and no answer changes nothing", () => {
  const before = list(["a.example", "b.example", "c.example"], { "d.example": "2026-11-05", "e.example": null, "f.example": null });
  const names = new Set(["a.example", "b.example", "c.example", "d.example", "e.example", "f.example", "new.example", "dead.example", "unknown.example"]);
  const answers = new Map([["a.example", true], ["b.example", false], ["d.example", false], ["e.example", true], ["new.example", true], ["dead.example", false]]);
  assert.deepEqual(next(before, names, answers, "2027-01-02"), {
    checked: "2027-01-02", working: ["a.example", "c.example", "e.example", "new.example"],
    stopped: { "b.example": "2027-01-01", "d.example": "2026-11-05", "dead.example": null, "f.example": null },
  });
});

test("a new day alone is no change", () => {
  const before = list(["a.example"], { "b.example": null });
  const same = compare(before, list(["a.example"], { "b.example": null }, "2027-01-02"));
  assert.deepEqual([same.changed, same.why], [false, null]);
  assert.equal(compare(before, list(["a.example", "b.example"])).changed, true, "one that receives mail again is");
});

test("every version of a day has its own number", () => {
  assert.equal(versionAfter("1.20261231.4", "2027-01-01"), "1.20270101.0");
  assert.equal(versionAfter("1.20270101.0", "2027-01-01"), "1.20270101.1");
  assert.equal(versionAfter("1.20270101.9", "2027-01-01"), "1.20270101.10");
});

test("stops when more than 5% comes, goes or loses its mail server", () => {
  const before = list(many(1000));
  assert.equal(compare(before, list([...many(1000), ...many(50, "n")])).why, null, "exactly 5% may");
  assert.match(compare(before, list([...many(1000), ...many(51, "n")])).why, /51 domains are new, 5\.1%/);
  assert.match(compare(before, list(many(949))).why, /51 domains are gone, 5\.1%/);
  assert.match(compare(before, list([...many(940), ...many(60, "n")])).why, /60 domains are new/, "also when the total stays the same");
  assert.match(compare(before, list(many(900), Object.fromEntries(many(1000).slice(900).map((n) => [n, "2027-01-01"])))).why, /100 domains lost their mail server/);
  assert.match(compare(before, list([])).why, /empty/);
  assert.equal(compare(list([], {}, null), list(many(1000))).why, null, "the first list has nothing to compare with");
  assert.equal(all(before).length, 1000);
});

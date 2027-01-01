import assert from "node:assert/strict";
import { test } from "node:test";
import { check, checked, isDisposable } from "../index.js";

test("an address, a domain and anything under a listed name", () => {
  for (const s of ["ana@mailinator.com", "mailinator.com", " Ana@MAILINATOR.com. ", "ana@eu.mailinator.com", '"a@b"@mailinator.com']) assert.equal(isDisposable(s), true, s);
  for (const s of ["ana@gmail.com", "ana@proton.me", "zz-mailinator.com", "mailinator.com.example.org", "com"]) assert.equal(isDisposable(s), false, s);
});

test("anything that is no address is simply not on the list", () => {
  for (const s of ["", " ", "@", "ana@", "ana", "1.2.3.4", "ana@[1.2.3.4]", "a@b c.com", "http://mailinator.com/x", "x".repeat(400) + ".com", null, undefined, 7, {}, ["mailinator.com"]]) {
    assert.deepEqual(check(s), { domain: null, disposable: false, listed: null, lastWorking: null }, String(s));
  }
});

test("check says which name matched and when it last received mail", () => {
  const r = check("ana@eu.mailinator.com");
  assert.deepEqual([r.domain, r.listed, r.lastWorking], ["eu.mailinator.com", "mailinator.com", checked]);
  assert.match(checked, /^\d{4}-\d\d-\d\d$/);
  assert.deepEqual(check("ana@gmail.com"), { domain: "gmail.com", disposable: false, listed: null, lastWorking: null });
});

test("a name in another script is looked up in its ASCII form", () => {
  assert.equal(check("ana@münchen.example").domain, "xn--mnchen-3ya.example");
});

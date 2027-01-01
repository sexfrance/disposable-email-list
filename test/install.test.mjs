// The packed package in an empty project, with nothing else around it and no network.
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("installs in an empty project, and works with import and require", { timeout: 120_000 }, () => {
  const root = fileURLToPath(new URL("..", import.meta.url)), dir = mkdtempSync(join(tmpdir(), "del-")), run = (cmd, cwd = dir) => execSync(cmd, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  try {
    run(`npm pack --silent --pack-destination "${dir}"`, root);
    writeFileSync(join(dir, "package.json"), "{}");
    run(`npm install --offline --no-audit --no-fund "./${readdirSync(dir).find((f) => f.endsWith(".tgz"))}"`);
    assert.deepEqual(readdirSync(join(dir, "node_modules")).filter((f) => !f.startsWith(".")), ["disposable-email-list"], "and brings nothing along");
    writeFileSync(join(dir, "a.mjs"), 'import { check, isDisposable } from "disposable-email-list"; console.log(isDisposable("a@yopmail.com"), isDisposable("a@gmail.com"), check("a@yopmail.com").listed);');
    writeFileSync(join(dir, "b.cjs"), 'const { isDisposable, checked } = require("disposable-email-list"); console.log(isDisposable("a@yopmail.com"), checked === require("disposable-email-list/domains.json").checked);');
    assert.equal(run("node a.mjs").trim(), "true false yopmail.com");
    assert.equal(run("node b.cjs").trim(), "true true");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

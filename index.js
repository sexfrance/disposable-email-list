"use strict";
// Works the same with import, with require, on a server and in a browser.
const list = require("./data/domains.json");

const working = new Set(list.working);
const stopped = new Map(Object.entries(list.stopped));

/** The domain of an address, or a domain by itself. Null when it is neither. */
function domainOf(input) {
  if (typeof input !== "string") return null;
  const typed = input.trim().slice(input.trim().lastIndexOf("@") + 1).replace(/\.$/, "");
  if (!typed || typed.length > 253 || /[\s/:?#\\[\]%]/.test(typed)) return null;
  try {
    const host = new URL("http://" + typed).hostname; // lower case, and münchen.example as xn--mnchen-3ya.example
    return host.includes(".") && !/^[\d.]+$/.test(host) ? host : null;
  } catch {
    return null;
  }
}

/** Everything the list knows about an address or a domain. */
function check(input) {
  const domain = domainOf(input);
  // mail.trash.example belongs to trash.example.
  for (let name = domain; name; name = name.includes(".") ? name.slice(name.indexOf(".") + 1) : "") {
    if (working.has(name)) return { domain, disposable: true, listed: name, lastWorking: list.checked };
    if (stopped.has(name)) return { domain, disposable: true, listed: name, lastWorking: stopped.get(name) };
  }
  return { domain, disposable: false, listed: null, lastWorking: null };
}

/** True when the address, or the domain, is on the list. */
function isDisposable(input) {
  return check(input).disposable;
}

exports.check = check;
exports.isDisposable = isDisposable;
exports.checked = list.checked;

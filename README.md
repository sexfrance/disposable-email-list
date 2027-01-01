# disposable-email-list

Checks whether an email address is a disposable one, such as those from Mailinator or 10 Minute Mail. It works offline, has no dependencies, and also tells you the last day a domain could receive mail.

```sh
npm install "github:sexfrance/disposable-email-list#semver:^1"
```

It is not on the npm registry yet, so npm gets it from here, and needs Git for that. `npm update` brings you the newest list.

```js
import { isDisposable, check } from "disposable-email-list";

isDisposable("ana@mailinator.com"); // true
isDisposable("ana@gmail.com");      // false

check("ana@eu.mailinator.com");
// {
//   domain: "eu.mailinator.com",
//   disposable: true,
//   listed: "mailinator.com",
//   lastWorking: "2027-01-01"
// }
```

It takes an address or a domain, and a subdomain counts as the domain above it. `require` works too, and TypeScript types are included. Something that is no address gives `false`, so check the format yourself first.

## The last working day

Many domains on lists like this one are dead. So this list looks at every domain once a day. `lastWorking` is the last day it could receive mail: its DNS named a mail server, and that server had an address.

| `lastWorking` | Meaning |
| --- | --- |
| The same as `checked` | It can receive mail now |
| An earlier day | It could until then |
| `null` | It could not at any time since January 2027, when we began to look |

`checked` is exported as well, and is the day the list in your version was checked. When the first list was made, 9,557 of its 15,256 domains could receive mail.

A domain that cannot receive mail stays on the list, because it can come back. If a signup needs a confirmation email, those are the ones you can ignore.

## What to do with the answer

Often, asking is better than refusing: "Please use an address you will keep, we send your invoices there." Some people use a disposable address only to be careful.

Forwarding services such as SimpleLogin, addy.io, DuckDuckGo and Apple's Hide My Email are not on the list. Their mail arrives in a real inbox.

## The list by itself

- [data/domains.txt](data/domains.txt) has one domain on each line.
- [data/domains.json](data/domains.json) has the days too: `working` are the domains that could receive mail on the day in `checked`, and `stopped` has the last day for each of the others.
- [data/log.csv](data/log.csv) has a line for every daily run.

A new version comes out on days when the list changed. The version has the day it was made in it, such as `1.20270101.0`.

## Where it comes from

The names come from two lists that look at a domain before they add it:

- [disposable-email-domains](https://github.com/disposable-email-domains/disposable-email-domains), CC0
- [fakefilter](https://github.com/7c/fakefilter), BSD 3-Clause

We leave out:

- normal providers, kept in [data/allow.txt](data/allow.txt) and tested on every build
- domains whose mail now goes to mailboxes at Google, Microsoft, Apple, Proton or Fastmail, because somebody normal has probably bought them since
- names under which anyone can register, such as `co.uk`
- domains whose owner asked us

This list does not include domains run by CyberTemp, which has the same owner.

If more than 5% of the list changes in one day, nothing is published until a person has looked at it.

## Remove a domain

Is your domain on the list by mistake? [Ask us to remove it](https://github.com/sexfrance/disposable-email-list/issues/new?template=remove-a-domain.yml), or [write to us](https://browly.io/contact) if you have no GitHub account. It then stays off, whatever the sources say.

Is a normal provider missing from `allow.txt`? Open an issue or a pull request.

## What a list cannot catch

New disposable domains appear every day, and a list only knows them afterwards. It also says nothing about a bot that signs up with a real Gmail or Outlook mailbox. For that you have to look at the visitor, not only at the address. That is what we make [Browly](https://browly.io/?utm_source=npm&utm_medium=readme) for, which has a free plan.

## Licence

MIT. The licences of the two sources are in [NOTICE](NOTICE).

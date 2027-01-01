# Looking after this list

Every day at 05:23 UTC the workflow [daily.yml](.github/workflows/daily.yml) refreshes the list, tests it and saves it here. When something changed it also makes a new version.

## When it stops

It opens an issue here with a link to its log, and GitHub sends an email. Nothing wrong was published, and people keep the last good version.

- **More than 5% changed.** Look at what a source did. If the change is right, run the workflow by hand with "Take a change of more than 5%".
- **A source or DNS did not answer.** It tries again the next day. If it goes on for days, see whether the source has moved.
- **npm refused.** The list is saved here already. The next run publishes it.

## Removing a domain

Add it to [data/removed.txt](data/removed.txt), and close the issue. It is gone with the next daily run, or right away if you run the workflow by hand.

## Putting it on npm

Until then, every version is a tag here, and npm installs it from GitHub. The part of the workflow that publishes is off.

npm trusts the workflow instead of a key, and that can only be set for a package that exists. So the first version goes by hand:

1. `npm login`, then `npm publish --access public`.
2. On npmjs.com, open the package, then Settings, then Trusted publishing. Choose GitHub Actions, this repository and `daily.yml`.
3. In this repository, open Settings, then Secrets and variables, then Actions, then Variables. Add `NPM` with the value `on`.
4. Run the workflow by hand within two days, or npm forgets the setting. It has to publish something for that, so do it on a later day than step 1.
5. In the settings on npmjs.com, turn off publishing with tokens.
6. Change the install line in the README to `npm install disposable-email-list`, and take out the sentence below it.

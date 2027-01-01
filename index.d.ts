export interface Result {
  /** The domain that was checked, in lower case. Null when the input holds none. */
  domain: string | null;
  /** Whether that domain, or one above it, is on the list. */
  disposable: boolean;
  /** The name on the list that matched: "trash.example" for "mail.trash.example". */
  listed: string | null;
  /**
   * The last day this domain could receive mail, such as "2027-01-01".
   * Null when it is not on the list, or could not since we began to look.
   */
  lastWorking: string | null;
}

/** True when an email address, or a domain, is on the list. */
export function isDisposable(input: string): boolean;

/** The same, with the name that matched and the last day it could receive mail. */
export function check(input: string): Result;

/** The day the list in this version was checked. */
export const checked: string;

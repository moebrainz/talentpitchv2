const EMAIL = /[\w.+-]+\s*(?:@|\(at\)|\[at\])\s*[\w-]+\s*(?:\.|\(dot\)|\[dot\])\s*[a-z]{2,}/i;
const LINK =
  /(?:https?:\/\/|www\.)\S+|\b(?:wa\.me|t\.me|bit\.ly|instagram\.com|facebook\.com|tiktok\.com)\b/i;
const HANDLE = /(?:^|\s)@[a-z0-9_.]{3,}/i;
// Nine or more digits, allowing the separators people use in phone numbers. Seasons such as
// "2024/2025" have eight digits, so they pass.
const PHONE = /\+?\d(?:[\s().-]*\d){8,}/;

/** True when free text appears to contain a phone number, email address, link or social handle. */
export function containsContactDetails(text: string): boolean {
  return EMAIL.test(text) || LINK.test(text) || HANDLE.test(text) || PHONE.test(text);
}

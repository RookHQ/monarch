/** What the matcher needs to know about a key. */
export interface AiCredentialPattern {
  id: string;
  label: string;
  /** What a complete key looks like. Tested against the whole text. */
  pattern?: RegExp | undefined;
}

/** Whether `text` as a whole looks like this key. `undefined` when it has no pattern to check. */
export function aiCredentialMatches(field: AiCredentialPattern, text: string): boolean | undefined {
  if (!field.pattern) return undefined;
  // A copy without `g` and `y`, which would make the answer depend on the last call.
  const found = new RegExp(field.pattern.source, field.pattern.flags.replace(/[gy]/g, '')).exec(
    text,
  );
  return found !== null && found[0].length === text.length;
}

const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const unquote = (text: string) => text.replace(/^["'`]+|["'`]+$/g, '');

/**
 * Finds keys in pasted text by what they look like: one key, several on lines
 * of their own, `NAME=value` lines or JSON, in any order. Returns the text for
 * each field it recognised. When a key fits more than one field, a name beside
 * it decides, then the field the person pasted into, then the first one free.
 */
export function aiCredentialsIn(
  text: string,
  fields: readonly AiCredentialPattern[],
  options: { pastedInto?: string | undefined; filled?: ReadonlySet<string> | undefined } = {},
): Map<string, string> {
  const found = new Map<string, string>();
  const place = (value: string, name: string) => {
    const fits = fields.filter((f) => !found.has(f.id) && aiCredentialMatches(f, value));
    const named = name ? plain(name) : '';
    const field =
      (named
        ? fits.find((f) => [f.id, f.label].some((n) => plain(n) && named.includes(plain(n))))
        : undefined) ??
      fits.find((f) => f.id === options.pastedInto) ??
      fits.find((f) => !options.filled?.has(f.id)) ??
      fits[0];
    if (!field) return false;
    found.set(field.id, value);
    return true;
  };

  const whole = text.trim();
  if (!whole || place(whole, '')) return found;

  let before = '';
  for (const piece of whole.split(/[\s,;{}]+/)) {
    const value = unquote(piece);
    if (!value) continue;
    if (place(value, before)) {
      before = '';
      continue;
    }
    const at = value.search(/[:=]/);
    if (at > 0 && place(unquote(value.slice(at + 1)), value.slice(0, at))) before = '';
    // Words that are no key may be the name of the next one: "Signing secret: …".
    else before += value;
  }
  return found;
}

/** Whether text holds more than one piece, so it cannot be a single key typed by hand. */
export const aiCredentialPieces = (text: string) => text.trim().split(/\s+/).length;

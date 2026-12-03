// A comma, a line break, or a dot that does not sit inside a word or a number (so "Node.js" and "v2.0" stay whole).
const SEPARATOR = /,|\r?\n|(?<![\p{L}\p{N}])\.|\.(?![\p{L}\p{N}])/u;
const LETTER_OR_DIGIT = /[\p{L}\p{N}]/gu;

/**
 * The responsibilities of the form as pills (page 23, Responsibilities): the text is split at commas, dots and line
 * breaks. Each item loses extra white space, is written in lower case with a capital first letter, and is skipped
 * when it has fewer than two letters or digits ("b", ":" and ";" are noise, not a responsibility).
 */
export function parseResponsibilities(text: string): string[] {
  return text
    .split(SEPARATOR)
    .map((item) => item.replace(/\s+/g, " ").trim().toLocaleLowerCase())
    .filter((item) => (item.match(LETTER_OR_DIGIT)?.length ?? 0) >= 2)
    .map((item) => item.charAt(0).toLocaleUpperCase() + item.slice(1));
}

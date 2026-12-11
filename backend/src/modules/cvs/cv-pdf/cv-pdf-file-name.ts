import type { CvPreview } from "../cv-preview/models/cv-preview";

const FALLBACK_NAME = "cv";
const MAX_LENGTH = 100;

/** Words joined with `-`, without accents. Letters of other alphabets (for example Cyrillic) stay. The case stays. */
function toSlug(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * The file name of the exported PDF: `lastName-firstName-positionName`
 * (Anna Nowak, Senior Developer becomes `Nowak-Anna-Senior-Developer.pdf`). A part that the owner
 * does not have is left out. When the owner has none of the three, the name is made from the CV name
 * in lower case (`Software Engineer, 5 years` becomes `software-engineer-5-years.pdf`). A name with
 * no letter or digit gives `cv.pdf`.
 */
export function toPdfFileName({
  lastName,
  firstName,
  position,
  name,
}: Pick<CvPreview, "lastName" | "firstName" | "position" | "name">): string {
  const parts = [lastName, firstName, position]
    .map((part) => toSlug(part ?? ""))
    .filter((part) => part !== "");
  const base = parts.length > 0 ? parts.join("-") : toSlug(name).toLowerCase();
  const slug = base.slice(0, MAX_LENGTH).replace(/-+$/g, "");
  return `${slug === "" ? FALLBACK_NAME : slug}.pdf`;
}

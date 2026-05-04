import type { SitePageCopy } from "@/lib/content/types";

export function parseSitePageCopy(input: unknown): SitePageCopy {
  if (typeof input !== "object" || input === null) {
    throw new Error("Site page copy must be an object");
  }
  const row = input as Record<string, unknown>;
  const slug = row.slug;
  const headline = row.headline;
  const subheadline = row.subheadline;
  const bodyParagraphs = row.bodyParagraphs;

  if (typeof slug !== "string" || slug.length === 0) {
    throw new Error('Site page requires non-empty string "slug"');
  }
  if (typeof headline !== "string" || headline.length === 0) {
    throw new Error('Site page requires non-empty string "headline"');
  }
  let sub: string | null;
  if (subheadline === undefined || subheadline === null) {
    sub = null;
  } else if (typeof subheadline === "string") {
    sub = subheadline;
  } else {
    throw new Error('Site page "subheadline" must be a string when provided');
  }

  if (!Array.isArray(bodyParagraphs)) {
    throw new Error('Site page requires string array "bodyParagraphs"');
  }
  const paragraphs = bodyParagraphs.map((p, i) => {
    if (typeof p !== "string") {
      throw new Error(`bodyParagraphs[${i}] must be a string`);
    }
    return p;
  });

  return {
    slug,
    headline,
    subheadline: sub,
    bodyParagraphs: paragraphs,
  };
}

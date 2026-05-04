import { describe, expect, it } from "vitest";

import sampleMenu from "@/content/menu/sample.menu.json";
import sampleHome from "@/content/pages/home.sample.json";
import { parseMenuDocument, parseSitePageCopy } from "@/lib/content";

describe("parseMenuDocument", () => {
  it("parses sample.menu.json", () => {
    const items = parseMenuDocument(sampleMenu);
    expect(items).toHaveLength(3);
    expect(items[0]?.id).toBe("mi-burger");
    expect(items[1]?.unitPriceCents).toBe(349);
  });

  it("rejects invalid menu payload", () => {
    expect(() => parseMenuDocument({ items: [{ id: 1 }] })).toThrow(/"id"/);
  });
});

describe("parseSitePageCopy", () => {
  it("parses home.sample.json", () => {
    const page = parseSitePageCopy(sampleHome);
    expect(page.slug).toBe("home");
    expect(page.bodyParagraphs).toHaveLength(2);
    expect(page.subheadline).toContain("Replace");
  });

  it("allows null subheadline", () => {
    const page = parseSitePageCopy({
      slug: "x",
      headline: "H",
      subheadline: null,
      bodyParagraphs: [],
    });
    expect(page.subheadline).toBeNull();
  });

  it("rejects invalid body paragraphs", () => {
    expect(() =>
      parseSitePageCopy({
        slug: "x",
        headline: "H",
        bodyParagraphs: [1],
      }),
    ).toThrow(/bodyParagraphs\[0\]/);
  });
});

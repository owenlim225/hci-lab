export interface SitePageCopy {
  readonly slug: string;
  readonly headline: string;
  readonly subheadline: string | null;
  readonly bodyParagraphs: readonly string[];
}

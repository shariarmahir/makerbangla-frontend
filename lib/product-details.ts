/**
 * Long-form product page content (Product page → Description): details text, a connection diagram and example code.
 * Stored in the backend (`products.details`), edited from Dashboard → Products → Page content. Shapes match the API.
 */
export const codeLanguages = {
  arduino: "Arduino (C++)",
  cpp: "C++",
  c: "C",
  micropython: "MicroPython",
  python: "Python",
  javascript: "JavaScript",
  bash: "Shell",
  text: "Plain text",
} as const;

export type CodeLanguage = keyof typeof codeLanguages;
export type CodeSnippet = { title: string; language: CodeLanguage; source: string };
export type ProductDetails = { description?: string; diagram?: string; diagramNote?: string; code?: CodeSnippet[] };
/** The dashboard editor works on a complete record; empty strings mean "not written yet". */
export type ProductDetailsDraft = { description: string; diagram: string; diagramNote: string; code: CodeSnippet[] };

export const emptyDetails: ProductDetailsDraft = { description: "", diagram: "", diagramNote: "", code: [] };

/**
 * Splits the description into blocks: blank lines separate paragraphs, lines starting with "- " or "* " become a
 * bulleted list, and a line ending in ":" on its own becomes a small heading. Plain text only, never HTML.
 */
export type DescriptionBlock = { kind: "p" | "h"; text: string } | { kind: "ul"; items: string[] };

export function descriptionBlocks(text: string): DescriptionBlock[] {
  const blocks: DescriptionBlock[] = [];
  for (const chunk of text.replace(/\r\n?/g, "\n").split(/\n\s*\n/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    let paragraph: string[] = [];
    const flush = () => { if (paragraph.length) blocks.push({ kind: "p", text: paragraph.join(" ") }); paragraph = []; };
    for (const line of lines) {
      const bullet = /^[-*•]\s+(.+)$/.exec(line);
      if (bullet) {
        flush();
        const last = blocks.at(-1);
        if (last?.kind === "ul") last.items.push(bullet[1]);
        else blocks.push({ kind: "ul", items: [bullet[1]] });
      } else if (lines.length > 1 && line.endsWith(":") && line.length <= 80 && !paragraph.length) {
        blocks.push({ kind: "h", text: line.slice(0, -1) });
      } else paragraph.push(line);
    }
    flush();
  }
  return blocks;
}

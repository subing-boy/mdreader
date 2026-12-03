import { describe, it, expect } from "vitest";
import { extractHeadings } from "../src/utils/tocExtractor";
import { DEMO_FILES, DEMO_TREE } from "../src/utils/fileSystem";

describe("TOC Heading Extractor", () => {
  it("should correctly extract markdown headings ignoring code blocks", () => {
    const md = "# Heading 1\n\nSome text\n## Heading 2\n\n```\n# Fake in code block\n```\n### Heading 3";
    const headings = extractHeadings(md);
    expect(headings.length).toBe(3);
    expect(headings[0].text).toBe("Heading 1");
    expect(headings[0].level).toBe(1);
    expect(headings[1].text).toBe("Heading 2");
    expect(headings[1].level).toBe(2);
    expect(headings[2].text).toBe("Heading 3");
    expect(headings[2].level).toBe(3);
  });
});

describe("Demo File System", () => {
  it("should have default typora demo files", () => {
    expect(DEMO_FILES["/demo/Typora-Features.md"]).toBeDefined();
    expect(DEMO_FILES["/demo/Typora-Features.md"]).toContain("Typora 风格所见即所得编辑器");
    expect(DEMO_TREE[0].children?.length).toBeGreaterThan(0);
  });
});

import { describe, expect, it } from "vitest";
import { buildDocs } from "@/lib/ask/docs";
import { evalCases } from "@/lib/ask/evals";
import { centre, cosine, keywordScore, meanVector, rankByKeywords, tokenize, type IndexedDoc } from "@/lib/ask/rank";
import { ASK_SUGGESTIONS } from "@/lib/ask/suggestions";

const docs = buildDocs();

describe("ask docs", () => {
  it("has unique ids", () => {
    const ids = docs.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("links every passage to a page on this site", () => {
    for (const doc of docs) expect(doc.href, doc.id).toMatch(/^\//);
  });

  it("only labels eval answers that exist", () => {
    for (const c of evalCases) {
      for (const prefix of c.expect) {
        expect(docs.some((d) => d.id.startsWith(prefix)), `${c.question} -> ${prefix}`).toBe(true);
      }
    }
  });
});

describe("ranking", () => {
  it("drops stop words and punctuation", () => {
    expect(tokenize("Has he used AWS, or Node.js?")).toEqual(["used", "aws", "node.js"]);
  });

  it("treats normalised vectors' dot product as cosine", () => {
    expect(cosine([1, 0], [1, 0])).toBe(1);
    expect(cosine([1, 0], [0, 1])).toBe(0);
  });

  it("matches word prefixes and simple plurals for longer words", () => {
    const doc = { id: "x", source: "", title: "", text: "Unit tests encode the rules for this app", href: "/" };
    expect(keywordScore(["test"], doc)).toBe(1);
    expect(keywordScore(["apps"], doc)).toBe(1);
    expect(keywordScore(["un"], doc)).toBe(0);
  });

  it("finds Kart Racer 3 for a keyword question", () => {
    const indexed: IndexedDoc[] = docs.map((d) => ({ ...d, vector: [] }));
    const [top] = rankByKeywords("kart racer replays", indexed);
    expect(top.doc.id).toMatch(/^project-kart-racer-3/);
  });

  it("does not rank about-intro first for suggestion chips under keyword ranking", () => {
    const indexed: IndexedDoc[] = docs.map((d) => ({ ...d, vector: [] }));
    for (const suggestion of ASK_SUGGESTIONS) {
      const [top] = rankByKeywords(suggestion, indexed);
      expect(top?.doc.id, suggestion).not.toBe("about-intro");
    }
  });
});

describe("ask centring", () => {
  it("removes part of the shared direction and keeps vectors unit length", () => {
    const vectors = [
      [0.8, 0.6],
      [0.6, 0.8],
    ];
    const mean = meanVector(vectors);
    expect(mean).toEqual([0.7, 0.7]);
    const [a, b] = vectors.map((v) => centre(v, mean));
    expect(Math.hypot(...a)).toBeCloseTo(1);
    // The two passages are told apart more clearly once the shared part is gone.
    expect(cosine(a, b)).toBeLessThan(cosine(vectors[0], vectors[1]));
  });
});

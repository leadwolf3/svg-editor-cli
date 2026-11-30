import { describe, expect, it } from "vitest";
import { Tokenizer } from "../../src/presentation/cli/Tokenizer.js";

describe("Tokenizer", () => {
  it("keeps quoted text as one argument", () => {
    expect(new Tokenizer().tokenize('create text title 20 40 "My Diagram"'))
      .toEqual(["create", "text", "title", "20", "40", "My Diagram"]);
  });

  it("only treats a leading hash as a comment", () => {
    const tokenizer = new Tokenizer();
    expect(tokenizer.tokenize("  # comment")).toEqual([]);
    expect(tokenizer.tokenize("create rect bg 0 0 10 10 #ffffff"))
      .toEqual(["create", "rect", "bg", "0", "0", "10", "10", "#ffffff"]);
  });
});


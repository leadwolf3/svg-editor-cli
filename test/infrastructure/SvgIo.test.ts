import { describe, expect, it } from "vitest";
import { SvgDocument } from "../../src/domain/SvgDocument.js";
import { Group } from "../../src/domain/shapes/Group.js";
import { Rect } from "../../src/domain/shapes/Rect.js";
import { TextShape } from "../../src/domain/shapes/TextShape.js";
import { SvgReader } from "../../src/infrastructure/svg/SvgReader.js";
import { SvgWriter } from "../../src/infrastructure/svg/SvgWriter.js";

describe("SVG IO", () => {
  it("round-trips nested supported shapes", () => {
    const original = new SvgDocument(400, 200);
    const group = new Group("flow");
    const rect = new Rect("start", 30, 70, 120, 60);
    rect.setAttribute("fill", "#4a90d9");
    group.addChild(rect);
    group.addChild(new TextShape("label", 40, 100, "A & <B>"));
    original.add(group);

    const xml = new SvgWriter().serialize(original);
    expect(xml).toContain("A &amp; &lt;B&gt;");
    const restored = new SvgReader().parse(xml).document;

    expect(restored.width).toBe(400);
    expect(restored.height).toBe(200);
    expect(restored.countElements()).toBe(3);
    expect(restored.find("label")).toBeInstanceOf(TextShape);
    expect((restored.find("label") as TextShape).text).toBe("A & <B>");
  });

  it("assigns deterministic ids and emits warnings", () => {
    const xml = `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10">
      <rect x="0" y="0" width="1" height="1"/>
      <rect id="rect2" x="1" y="1" width="1" height="1"/>
      <rect x="2" y="2" width="1" height="1"/>
    </svg>`;
    const result = new SvgReader().parse(xml);
    expect(result.document.find("rect1")).toBeDefined();
    expect(result.document.find("rect3")).toBeDefined();
    expect(result.warnings).toEqual([
      "warning: assigned id rect1 to unnamed <rect>",
      "warning: assigned id rect3 to unnamed <rect>",
    ]);
  });

  it("does not auto-assign an id that is explicitly used later", () => {
    const xml = `<svg width="10" height="10">
      <rect x="0" y="0" width="1" height="1"/>
      <rect id="rect1" x="1" y="1" width="1" height="1"/>
    </svg>`;
    const result = new SvgReader().parse(xml);
    expect(result.document.find("rect1")).toBeDefined();
    expect(result.document.find("rect2")).toBeDefined();
    expect(result.warnings).toEqual(["warning: assigned id rect2 to unnamed <rect>"]);
  });

  it("rejects duplicate ids without producing a partial result", () => {
    const xml = `<svg width="10" height="10">
      <rect id="same" x="0" y="0" width="1" height="1"/>
      <circle id="same" cx="1" cy="1" r="1"/>
    </svg>`;
    expect(() => new SvgReader().parse(xml)).toThrow("id already exists: same");
  });

  it("rejects unsupported SVG elements rather than dropping content", () => {
    const xml = `<svg width="10" height="10"><path id="p1" d="M0 0"/></svg>`;
    expect(() => new SvgReader().parse(xml)).toThrow("unsupported SVG element: path");
  });

  it("preserves imported attributes that are outside the set command whitelist", () => {
    const xml = `<svg width="100" height="100">
      <g id="g1" transform="translate(10,20)">
        <text id="t1" x="1" y="2" font-size="16" text-anchor="middle">hello</text>
      </g>
    </svg>`;
    const restored = new SvgWriter().serialize(new SvgReader().parse(xml).document);
    expect(restored).toContain('transform="translate(10,20)"');
    expect(restored).toContain('font-size="16"');
    expect(restored).toContain('text-anchor="middle"');
  });
});


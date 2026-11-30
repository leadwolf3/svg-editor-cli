import { describe, expect, it } from "vitest";
import { SvgDocument } from "../../src/domain/SvgDocument.js";
import { Circle } from "../../src/domain/shapes/Circle.js";
import { Group } from "../../src/domain/shapes/Group.js";
import { Rect } from "../../src/domain/shapes/Rect.js";
import { TextShape } from "../../src/domain/shapes/TextShape.js";

describe("SvgDocument and Composite", () => {
  it("moves and scales a group recursively", () => {
    const document = new SvgDocument();
    const group = new Group("node");
    const rect = new Rect("r1", 10, 20, 100, 50);
    const text = new TextShape("t1", 20, 40, "hello");
    group.addChild(rect);
    group.addChild(text);
    document.add(group);

    group.move(5, 10);
    group.scale(2);

    expect([rect.x, rect.y, rect.width, rect.height]).toEqual([30, 60, 200, 100]);
    expect([text.x, text.y]).toEqual([50, 100]);
  });

  it("enforces globally unique ids", () => {
    const document = new SvgDocument();
    document.add(new Rect("same", 0, 0, 1, 1));
    expect(() => document.add(new Circle("same", 0, 0, 1))).toThrow("id already exists: same");
  });

  it("groups in argument order and can restore children by ungrouping", () => {
    const document = new SvgDocument();
    const parent = new Group("parent");
    document.add(parent);
    document.add(new Rect("a", 0, 0, 1, 1), parent);
    document.add(new Rect("b", 0, 0, 1, 1), parent);
    document.add(new Rect("c", 0, 0, 1, 1), parent);

    const group = document.group("inner", ["c", "a"]);
    expect(group.getChildren().map((shape) => shape.id)).toEqual(["c", "a"]);
    expect(parent.getChildren().map((shape) => shape.id)).toEqual(["b", "inner"]);

    document.ungroup("inner");
    expect(parent.getChildren().map((shape) => shape.id)).toEqual(["b", "c", "a"]);
  });

  it("rejects ancestor and descendant in the same group command atomically", () => {
    const document = new SvgDocument();
    const group = new Group("g1");
    group.addChild(new Rect("r1", 0, 0, 1, 1));
    document.add(group);

    expect(() => document.group("bad", ["r1", "g1"]))
      .toThrow("cannot group a container into its own descendant: g1");
    expect(document.getRoots().map((shape) => shape.id)).toEqual(["g1"]);
    expect(group.getChildren()[0]?.id).toBe("r1");
  });

  it("prevents addto cycles", () => {
    const document = new SvgDocument();
    const outer = new Group("outer");
    const inner = new Group("inner");
    outer.addChild(inner);
    document.add(outer);

    expect(() => document.addTo("inner", "outer"))
      .toThrow("cannot add a container into its own descendant: outer");
  });

  it("treats top-level ungroup as an explicit error", () => {
    const document = new SvgDocument();
    document.add(new Group("scene"));
    expect(() => document.ungroup("scene")).toThrow("cannot ungroup top-level container: scene");
  });
});


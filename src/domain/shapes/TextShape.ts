import { NumericValue } from "../NumericValue.js";
import { Shape } from "./Shape.js";
import type { ShapeVisitor } from "./ShapeVisitor.js";

export class TextShape extends Shape {
  #x: number;
  #y: number;
  #text: string;

  public constructor(id: string, x: number, y: number, text: string) {
    super(id);
    this.#x = x;
    this.#y = y;
    this.#text = text;
  }

  public get kind(): string { return "text"; }
  public get x(): number { return this.#x; }
  public get y(): number { return this.#y; }
  public get text(): string { return this.#text; }

  public move(dx: number, dy: number): void { this.#x += dx; this.#y += dy; }
  public scale(factor: number): void { this.#x *= factor; this.#y *= factor; }

  protected setSpecificAttribute(name: string, value: string): boolean {
    switch (name) {
      case "x": this.#x = NumericValue.parse(value, "x"); return true;
      case "y": this.#y = NumericValue.parse(value, "y"); return true;
      case "text": this.#text = value; return true;
      default: return false;
    }
  }

  public clone(): TextShape {
    const copy = new TextShape(this.id, this.#x, this.#y, this.#text);
    this.copyCommonAttributesTo(copy);
    return copy;
  }

  public accept<T>(visitor: ShapeVisitor<T>): T { return visitor.visitText(this); }
}


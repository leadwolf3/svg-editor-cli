import { NumericValue } from "../NumericValue.js";
import { Shape } from "./Shape.js";
import type { ShapeVisitor } from "./ShapeVisitor.js";

export class Rect extends Shape {
  #x: number;
  #y: number;
  #width: number;
  #height: number;

  public constructor(id: string, x: number, y: number, width: number, height: number) {
    super(id);
    this.#x = x;
    this.#y = y;
    this.#width = NumericValue.requireNonNegative(width, "width");
    this.#height = NumericValue.requireNonNegative(height, "height");
  }

  public get kind(): string { return "rect"; }
  public get x(): number { return this.#x; }
  public get y(): number { return this.#y; }
  public get width(): number { return this.#width; }
  public get height(): number { return this.#height; }

  public move(dx: number, dy: number): void {
    this.#x += dx;
    this.#y += dy;
  }

  public scale(factor: number): void {
    this.#x *= factor;
    this.#y *= factor;
    this.#width *= factor;
    this.#height *= factor;
  }

  protected setSpecificAttribute(name: string, value: string): boolean {
    switch (name) {
      case "x": this.#x = NumericValue.parse(value, name); return true;
      case "y": this.#y = NumericValue.parse(value, name); return true;
      case "width": this.#width = NumericValue.requireNonNegative(NumericValue.parse(value, name), "width"); return true;
      case "height": this.#height = NumericValue.requireNonNegative(NumericValue.parse(value, name), "height"); return true;
      default: return false;
    }
  }

  public clone(): Rect {
    const copy = new Rect(this.id, this.#x, this.#y, this.#width, this.#height);
    this.copyCommonAttributesTo(copy);
    return copy;
  }

  public accept<T>(visitor: ShapeVisitor<T>): T { return visitor.visitRect(this); }
}


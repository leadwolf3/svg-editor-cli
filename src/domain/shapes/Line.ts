import { NumericValue } from "../NumericValue.js";
import { Shape } from "./Shape.js";
import type { ShapeVisitor } from "./ShapeVisitor.js";

export class Line extends Shape {
  #x1: number;
  #y1: number;
  #x2: number;
  #y2: number;

  public constructor(id: string, x1: number, y1: number, x2: number, y2: number) {
    super(id);
    this.#x1 = x1;
    this.#y1 = y1;
    this.#x2 = x2;
    this.#y2 = y2;
  }

  public get kind(): string { return "line"; }
  public get x1(): number { return this.#x1; }
  public get y1(): number { return this.#y1; }
  public get x2(): number { return this.#x2; }
  public get y2(): number { return this.#y2; }

  public move(dx: number, dy: number): void {
    this.#x1 += dx; this.#y1 += dy; this.#x2 += dx; this.#y2 += dy;
  }

  public scale(factor: number): void {
    this.#x1 *= factor; this.#y1 *= factor; this.#x2 *= factor; this.#y2 *= factor;
  }

  protected setSpecificAttribute(name: string, value: string): boolean {
    switch (name) {
      case "x1": this.#x1 = NumericValue.parse(value, name); return true;
      case "y1": this.#y1 = NumericValue.parse(value, name); return true;
      case "x2": this.#x2 = NumericValue.parse(value, name); return true;
      case "y2": this.#y2 = NumericValue.parse(value, name); return true;
      default: return false;
    }
  }

  public clone(): Line {
    const copy = new Line(this.id, this.#x1, this.#y1, this.#x2, this.#y2);
    this.copyCommonAttributesTo(copy);
    return copy;
  }

  public accept<T>(visitor: ShapeVisitor<T>): T { return visitor.visitLine(this); }
}


import { NumericValue } from "../NumericValue.js";
import { Shape } from "./Shape.js";
import type { ShapeVisitor } from "./ShapeVisitor.js";

export class Ellipse extends Shape {
  #cx: number;
  #cy: number;
  #rx: number;
  #ry: number;

  public constructor(id: string, cx: number, cy: number, rx: number, ry: number) {
    super(id);
    this.#cx = cx;
    this.#cy = cy;
    this.#rx = NumericValue.requireNonNegative(rx, "rx");
    this.#ry = NumericValue.requireNonNegative(ry, "ry");
  }

  public get kind(): string { return "ellipse"; }
  public get cx(): number { return this.#cx; }
  public get cy(): number { return this.#cy; }
  public get rx(): number { return this.#rx; }
  public get ry(): number { return this.#ry; }

  public move(dx: number, dy: number): void { this.#cx += dx; this.#cy += dy; }
  public scale(factor: number): void { this.#cx *= factor; this.#cy *= factor; this.#rx *= factor; this.#ry *= factor; }

  protected setSpecificAttribute(name: string, value: string): boolean {
    switch (name) {
      case "cx": this.#cx = NumericValue.parse(value, name); return true;
      case "cy": this.#cy = NumericValue.parse(value, name); return true;
      case "rx": this.#rx = NumericValue.requireNonNegative(NumericValue.parse(value, name), "rx"); return true;
      case "ry": this.#ry = NumericValue.requireNonNegative(NumericValue.parse(value, name), "ry"); return true;
      default: return false;
    }
  }

  public clone(): Ellipse {
    const copy = new Ellipse(this.id, this.#cx, this.#cy, this.#rx, this.#ry);
    this.copyCommonAttributesTo(copy);
    return copy;
  }

  public accept<T>(visitor: ShapeVisitor<T>): T { return visitor.visitEllipse(this); }
}


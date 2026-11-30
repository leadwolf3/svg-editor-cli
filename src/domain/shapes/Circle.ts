import { NumericValue } from "../NumericValue.js";
import { Shape } from "./Shape.js";
import type { ShapeVisitor } from "./ShapeVisitor.js";

export class Circle extends Shape {
  #cx: number;
  #cy: number;
  #radius: number;

  public constructor(id: string, cx: number, cy: number, radius: number) {
    super(id);
    this.#cx = cx;
    this.#cy = cy;
    this.#radius = NumericValue.requireNonNegative(radius, "r");
  }

  public get kind(): string { return "circle"; }
  public get cx(): number { return this.#cx; }
  public get cy(): number { return this.#cy; }
  public get radius(): number { return this.#radius; }

  public move(dx: number, dy: number): void { this.#cx += dx; this.#cy += dy; }
  public scale(factor: number): void { this.#cx *= factor; this.#cy *= factor; this.#radius *= factor; }

  protected setSpecificAttribute(name: string, value: string): boolean {
    switch (name) {
      case "cx": this.#cx = NumericValue.parse(value, name); return true;
      case "cy": this.#cy = NumericValue.parse(value, name); return true;
      case "r": this.#radius = NumericValue.requireNonNegative(NumericValue.parse(value, name), "r"); return true;
      default: return false;
    }
  }

  public clone(): Circle {
    const copy = new Circle(this.id, this.#cx, this.#cy, this.#radius);
    this.copyCommonAttributesTo(copy);
    return copy;
  }

  public accept<T>(visitor: ShapeVisitor<T>): T { return visitor.visitCircle(this); }
}


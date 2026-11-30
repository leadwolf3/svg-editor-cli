import { Shape } from "./Shape.js";
import type { ShapeVisitor } from "./ShapeVisitor.js";

export class Group extends Shape {
  readonly #children: Shape[] = [];

  public constructor(id: string) {
    super(id);
  }

  public get kind(): string { return "g"; }

  public getChildren(): readonly Shape[] {
    return this.#children;
  }

  public addChild(shape: Shape, index = this.#children.length): void {
    this.#children.splice(index, 0, shape);
    shape.attachTo(this);
  }

  public removeChild(shape: Shape): number {
    const index = this.#children.indexOf(shape);
    if (index >= 0) {
      this.#children.splice(index, 1);
      shape.attachTo(null);
    }
    return index;
  }

  public indexOf(shape: Shape): number {
    return this.#children.indexOf(shape);
  }

  public contains(candidate: Shape): boolean {
    for (const child of this.#children) {
      if (child === candidate) return true;
      if (child instanceof Group && child.contains(candidate)) return true;
    }
    return false;
  }

  public move(dx: number, dy: number): void {
    for (const child of this.#children) child.move(dx, dy);
  }

  public scale(factor: number): void {
    for (const child of this.#children) child.scale(factor);
  }

  protected setSpecificAttribute(): boolean { return false; }

  public clone(): Group {
    const copy = new Group(this.id);
    this.copyCommonAttributesTo(copy);
    for (const child of this.#children) copy.addChild(child.clone());
    return copy;
  }

  public accept<T>(visitor: ShapeVisitor<T>): T { return visitor.visitGroup(this); }
}


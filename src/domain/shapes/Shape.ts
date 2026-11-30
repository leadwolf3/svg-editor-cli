import { EditorError } from "../EditorError.js";
import type { Group } from "./Group.js";
import type { ShapeVisitor } from "./ShapeVisitor.js";

export abstract class Shape {
  readonly #id: string;
  readonly #commonAttributes = new Map<string, string>();
  readonly #importedAttributes = new Map<string, string>();
  #parent: Group | null = null;

  protected constructor(id: string) {
    if (id.length === 0) {
      throw new EditorError("id must not be empty");
    }
    this.#id = id;
  }

  public get id(): string {
    return this.#id;
  }

  public get parent(): Group | null {
    return this.#parent;
  }

  public attachTo(parent: Group | null): void {
    this.#parent = parent;
  }

  public getCommonAttributes(): ReadonlyMap<string, string> {
    return this.#commonAttributes;
  }

  public getImportedAttributes(): ReadonlyMap<string, string> {
    return this.#importedAttributes;
  }

  public preserveImportedAttribute(name: string, value: string): void {
    this.#importedAttributes.set(name, value);
  }

  public setAttribute(name: string, value: string): void {
    if (Shape.isCommonAttribute(name)) {
      this.#commonAttributes.set(name, value);
      return;
    }
    if (!this.setSpecificAttribute(name, value)) {
      throw new EditorError(`unknown attribute: ${name}`);
    }
  }

  protected copyAttributesTo(target: Shape): void {
    for (const [name, value] of this.#commonAttributes) {
      target.#commonAttributes.set(name, value);
    }
    for (const [name, value] of this.#importedAttributes) {
      target.#importedAttributes.set(name, value);
    }
  }

  private static isCommonAttribute(name: string): boolean {
    return name === "fill" || name === "stroke" || name === "stroke-width";
  }

  public abstract get kind(): string;
  public abstract move(dx: number, dy: number): void;
  public abstract scale(factor: number): void;
  protected abstract setSpecificAttribute(name: string, value: string): boolean;
  public abstract clone(): Shape;
  public abstract accept<T>(visitor: ShapeVisitor<T>): T;
}


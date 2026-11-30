import { EditorError } from "./EditorError.js";
import { NumericValue } from "./NumericValue.js";
import { Group } from "./shapes/Group.js";
import type { Shape } from "./shapes/Shape.js";

export class SvgDocument {
  readonly #roots: Shape[] = [];
  #width: number;
  #height: number;

  public constructor(width = 800, height = 600) {
    this.#width = NumericValue.requirePositive(width, "canvas dimensions must be positive");
    this.#height = NumericValue.requirePositive(height, "canvas dimensions must be positive");
  }

  public get width(): number { return this.#width; }
  public get height(): number { return this.#height; }

  public resize(width: number, height: number): void {
    const validatedWidth = NumericValue.requirePositive(width, "canvas dimensions must be positive");
    const validatedHeight = NumericValue.requirePositive(height, "canvas dimensions must be positive");
    this.#width = validatedWidth;
    this.#height = validatedHeight;
  }

  public getRoots(): readonly Shape[] { return this.#roots; }

  public find(id: string): Shape | undefined {
    const visit = (shapes: readonly Shape[]): Shape | undefined => {
      for (const shape of shapes) {
        if (shape.id === id) return shape;
        if (shape instanceof Group) {
          const found = visit(shape.getChildren());
          if (found) return found;
        }
      }
      return undefined;
    };
    return visit(this.#roots);
  }

  public requireShape(id: string): Shape {
    const shape = this.find(id);
    if (!shape) throw new EditorError(`no such shape: ${id}`);
    return shape;
  }

  public requireContainer(id: string): Group {
    const shape = this.find(id);
    if (!shape) throw new EditorError(`no such container: ${id}`);
    if (!(shape instanceof Group)) throw new EditorError(`not a container: ${id}`);
    return shape;
  }

  public add(shape: Shape, parent: Group | null = null, index?: number): void {
    if (this.find(shape.id)) throw new EditorError(`id already exists: ${shape.id}`);
    this.insertDetached(shape, parent, index);
  }

  public delete(id: string): Shape {
    const shape = this.requireShape(id);
    this.detach(shape);
    return shape;
  }

  public group(newId: string, ids: readonly string[]): Group {
    if (this.find(newId)) throw new EditorError(`id already exists: ${newId}`);
    if (ids.length === 0) throw new EditorError("group requires at least one shape");
    if (new Set(ids).size !== ids.length) throw new EditorError("group contains duplicate ids");

    const selected = ids.map((id) => this.requireShape(id));
    for (const shape of selected) {
      if (shape instanceof Group && selected.some((other) => other !== shape && shape.contains(other))) {
        throw new EditorError(`cannot group a container into its own descendant: ${shape.id}`);
      }
    }

    const first = selected[0]!;
    const parent = first.parent;
    const originalIndex = this.indexWithinParent(first);
    for (const shape of selected) this.detach(shape);

    const group = new Group(newId);
    for (const shape of selected) group.addChild(shape);
    const siblings = parent ? parent.getChildren() : this.#roots;
    this.insertDetached(group, parent, Math.min(originalIndex, siblings.length));
    return group;
  }

  public ungroup(id: string): readonly Shape[] {
    const group = this.requireContainer(id);
    const parent = group.parent;
    if (!parent) throw new EditorError(`cannot ungroup top-level container: ${id}`);
    const index = parent.indexOf(group);
    const children = [...group.getChildren()];
    parent.removeChild(group);
    for (const child of children) group.removeChild(child);
    children.forEach((child, offset) => parent.addChild(child, index + offset));
    return children;
  }

  public addTo(groupId: string, shapeId: string): void {
    const group = this.requireContainer(groupId);
    const shape = this.requireShape(shapeId);
    if (shape === group || (shape instanceof Group && shape.contains(group))) {
      throw new EditorError(`cannot add a container into its own descendant: ${shape.id}`);
    }
    this.detach(shape);
    group.addChild(shape);
  }

  public bringToFront(id: string): void { this.reorder(id, true); }
  public sendToBack(id: string): void { this.reorder(id, false); }

  public countElements(): number {
    const count = (shapes: readonly Shape[]): number => shapes.reduce(
      (sum, shape) => sum + 1 + (shape instanceof Group ? count(shape.getChildren()) : 0), 0,
    );
    return count(this.#roots);
  }

  public clone(): SvgDocument {
    const copy = new SvgDocument(this.#width, this.#height);
    for (const root of this.#roots) copy.add(root.clone());
    return copy;
  }

  private reorder(id: string, front: boolean): void {
    const shape = this.requireShape(id);
    const parent = shape.parent;
    this.detach(shape);
    const siblings = parent ? parent.getChildren() : this.#roots;
    this.insertDetached(shape, parent, front ? siblings.length : 0);
  }

  private indexWithinParent(shape: Shape): number {
    return shape.parent ? shape.parent.indexOf(shape) : this.#roots.indexOf(shape);
  }

  private detach(shape: Shape): void {
    if (shape.parent) {
      shape.parent.removeChild(shape);
      return;
    }
    const index = this.#roots.indexOf(shape);
    if (index >= 0) this.#roots.splice(index, 1);
    shape.attachTo(null);
  }

  private insertDetached(shape: Shape, parent: Group | null, index?: number): void {
    if (parent) {
      parent.addChild(shape, index ?? parent.getChildren().length);
      return;
    }
    this.#roots.splice(index ?? this.#roots.length, 0, shape);
    shape.attachTo(null);
  }
}


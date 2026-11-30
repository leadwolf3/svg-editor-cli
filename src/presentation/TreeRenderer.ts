import type { SvgDocument } from "../domain/SvgDocument.js";
import { Group } from "../domain/shapes/Group.js";
import type { Shape } from "../domain/shapes/Shape.js";
import { NumberDisplay } from "./NumberDisplay.js";
import { ShapeSummaryVisitor } from "./ShapeSummaryVisitor.js";

export class TreeRenderer {
  readonly #summary = new ShapeSummaryVisitor();

  public render(document: SvgDocument, rootId?: string): string[] {
    if (rootId) {
      const root = document.requireShape(rootId);
      const lines = [root.accept(this.#summary)];
      if (root instanceof Group) this.renderChildren(root.getChildren(), "", lines);
      return lines;
    }

    const lines = [`svg (${NumberDisplay.format(document.width)}x${NumberDisplay.format(document.height)})`];
    this.renderChildren(document.getRoots(), "", lines);
    return lines;
  }

  private renderChildren(children: readonly Shape[], prefix: string, lines: string[]): void {
    children.forEach((shape, index) => {
      const last = index === children.length - 1;
      lines.push(`${prefix}${last ? "└──" : "├──"} ${shape.accept(this.#summary)}`);
      if (shape instanceof Group) {
        this.renderChildren(shape.getChildren(), `${prefix}${last ? "    " : "│   "}`, lines);
      }
    });
  }
}


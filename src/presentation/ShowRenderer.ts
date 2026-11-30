import type { SvgDocument } from "../domain/SvgDocument.js";
import { ShapeDetailsVisitor } from "./ShapeDetailsVisitor.js";

export class ShowRenderer {
  readonly #details = new ShapeDetailsVisitor();

  public render(document: SvgDocument, id: string): string[] {
    const shape = document.requireShape(id);
    const parent = shape.parent ? `g#${shape.parent.id}` : "svg";
    const lines = [`${shape.kind}#${shape.id}  parent=${parent}`];
    lines.push(...shape.accept(this.#details).map((line) => `  ${line}`));
    const styles = [...shape.getCommonAttributes()].map(([name, value]) => `${name}=${value}`);
    if (styles.length > 0) lines.push(`  ${styles.join(" ")}`);
    return lines;
  }
}


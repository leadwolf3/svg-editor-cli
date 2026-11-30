import { writeFileSync } from "node:fs";
import { EditorError } from "../../domain/EditorError.js";
import type { SvgDocument } from "../../domain/SvgDocument.js";
import type { Circle } from "../../domain/shapes/Circle.js";
import type { Ellipse } from "../../domain/shapes/Ellipse.js";
import type { Group } from "../../domain/shapes/Group.js";
import type { Line } from "../../domain/shapes/Line.js";
import type { Rect } from "../../domain/shapes/Rect.js";
import type { Shape } from "../../domain/shapes/Shape.js";
import type { ShapeVisitor } from "../../domain/shapes/ShapeVisitor.js";
import type { TextShape } from "../../domain/shapes/TextShape.js";

export class SvgWriter implements ShapeVisitor<string> {
  #depth = 1;

  public serialize(document: SvgDocument): string {
    this.#depth = 1;
    const body = document.getRoots().map((shape) => shape.accept(this)).join("\n");
    const bodyWithNewline = body.length > 0 ? `\n${body}\n` : "\n";
    return `<?xml version="1.0" encoding="UTF-8"?>\n`
      + `<svg xmlns="http://www.w3.org/2000/svg" width="${this.number(document.width)}" height="${this.number(document.height)}" viewBox="0 0 ${this.number(document.width)} ${this.number(document.height)}">`
      + bodyWithNewline
      + `</svg>\n`;
  }

  public write(document: SvgDocument, filePath: string): void {
    try {
      writeFileSync(filePath, this.serialize(document), "utf8");
    } catch {
      throw new EditorError(`cannot write file: ${filePath}`);
    }
  }

  public visitRect(shape: Rect): string {
    return this.empty("rect", shape, [
      ["x", this.number(shape.x)], ["y", this.number(shape.y)],
      ["width", this.number(shape.width)], ["height", this.number(shape.height)],
    ]);
  }

  public visitCircle(shape: Circle): string {
    return this.empty("circle", shape, [
      ["cx", this.number(shape.cx)], ["cy", this.number(shape.cy)], ["r", this.number(shape.radius)],
    ]);
  }

  public visitEllipse(shape: Ellipse): string {
    return this.empty("ellipse", shape, [
      ["cx", this.number(shape.cx)], ["cy", this.number(shape.cy)],
      ["rx", this.number(shape.rx)], ["ry", this.number(shape.ry)],
    ]);
  }

  public visitLine(shape: Line): string {
    return this.empty("line", shape, [
      ["x1", this.number(shape.x1)], ["y1", this.number(shape.y1)],
      ["x2", this.number(shape.x2)], ["y2", this.number(shape.y2)],
    ]);
  }

  public visitText(shape: TextShape): string {
    const attributes = this.attributes(shape, [
      ["x", this.number(shape.x)], ["y", this.number(shape.y)],
    ]);
    return `${this.indent()}<text ${attributes}>${this.escapeText(shape.text)}</text>`;
  }

  public visitGroup(shape: Group): string {
    const attributes = this.attributes(shape, []);
    if (shape.getChildren().length === 0) return `${this.indent()}<g ${attributes}/>`;
    const opening = `${this.indent()}<g ${attributes}>`;
    this.#depth += 1;
    const children = shape.getChildren().map((child) => child.accept(this)).join("\n");
    this.#depth -= 1;
    return `${opening}\n${children}\n${this.indent()}</g>`;
  }

  private empty(tag: string, shape: Shape, specific: readonly (readonly [string, string])[]): string {
    return `${this.indent()}<${tag} ${this.attributes(shape, specific)}/>`;
  }

  private attributes(shape: Shape, specific: readonly (readonly [string, string])[]): string {
    const pairs: Array<readonly [string, string]> = [["id", shape.id], ...specific];
    for (const pair of shape.getCommonAttributes()) pairs.push(pair);
    for (const pair of shape.getImportedAttributes()) pairs.push(pair);
    return pairs.map(([name, value]) => `${name}="${this.escapeAttribute(value)}"`).join(" ");
  }

  private indent(): string { return "  ".repeat(this.#depth); }
  private number(value: number): string { return Number.isInteger(value) ? String(value) : String(value); }

  private escapeAttribute(value: string): string {
    return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  }

  private escapeText(value: string): string {
    return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  }
}


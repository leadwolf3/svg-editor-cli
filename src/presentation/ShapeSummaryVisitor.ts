import type { Circle } from "../domain/shapes/Circle.js";
import type { Ellipse } from "../domain/shapes/Ellipse.js";
import type { Group } from "../domain/shapes/Group.js";
import type { Line } from "../domain/shapes/Line.js";
import type { Rect } from "../domain/shapes/Rect.js";
import type { Shape } from "../domain/shapes/Shape.js";
import type { ShapeVisitor } from "../domain/shapes/ShapeVisitor.js";
import type { TextShape } from "../domain/shapes/TextShape.js";
import { NumberDisplay } from "./NumberDisplay.js";

export class ShapeSummaryVisitor implements ShapeVisitor<string> {
  public visitRect(shape: Rect): string {
    return `rect#${shape.id}  x=${this.n(shape.x)} y=${this.n(shape.y)} w=${this.n(shape.width)} h=${this.n(shape.height)}${this.styles(shape)}`;
  }

  public visitCircle(shape: Circle): string {
    return `circle#${shape.id}  cx=${this.n(shape.cx)} cy=${this.n(shape.cy)} r=${this.n(shape.radius)}${this.styles(shape)}`;
  }

  public visitEllipse(shape: Ellipse): string {
    return `ellipse#${shape.id}  cx=${this.n(shape.cx)} cy=${this.n(shape.cy)} rx=${this.n(shape.rx)} ry=${this.n(shape.ry)}${this.styles(shape)}`;
  }

  public visitLine(shape: Line): string {
    return `line#${shape.id}  (${this.n(shape.x1)},${this.n(shape.y1)}) -> (${this.n(shape.x2)},${this.n(shape.y2)})${this.styles(shape)}`;
  }

  public visitText(shape: TextShape): string {
    return `text#${shape.id}  (${this.n(shape.x)},${this.n(shape.y)}) "${shape.text}"${this.styles(shape)}`;
  }

  public visitGroup(shape: Group): string { return `g#${shape.id}${this.styles(shape)}`; }

  private styles(shape: Shape): string {
    const values = [...shape.getCommonAttributes()].map(([name, value]) => `${name}=${value}`);
    return values.length > 0 ? ` ${values.join(" ")}` : "";
  }

  private n(value: number): string { return NumberDisplay.format(value); }
}


import type { Circle } from "../domain/shapes/Circle.js";
import type { Ellipse } from "../domain/shapes/Ellipse.js";
import type { Group } from "../domain/shapes/Group.js";
import type { Line } from "../domain/shapes/Line.js";
import type { Rect } from "../domain/shapes/Rect.js";
import type { ShapeVisitor } from "../domain/shapes/ShapeVisitor.js";
import type { TextShape } from "../domain/shapes/TextShape.js";
import { NumberDisplay } from "./NumberDisplay.js";

export class ShapeDetailsVisitor implements ShapeVisitor<string[]> {
  public visitRect(shape: Rect): string[] { return [`x=${this.n(shape.x)} y=${this.n(shape.y)} width=${this.n(shape.width)} height=${this.n(shape.height)}`]; }
  public visitCircle(shape: Circle): string[] { return [`cx=${this.n(shape.cx)} cy=${this.n(shape.cy)} r=${this.n(shape.radius)}`]; }
  public visitEllipse(shape: Ellipse): string[] { return [`cx=${this.n(shape.cx)} cy=${this.n(shape.cy)} rx=${this.n(shape.rx)} ry=${this.n(shape.ry)}`]; }
  public visitLine(shape: Line): string[] { return [`x1=${this.n(shape.x1)} y1=${this.n(shape.y1)} x2=${this.n(shape.x2)} y2=${this.n(shape.y2)}`]; }
  public visitText(shape: TextShape): string[] { return [`x=${this.n(shape.x)} y=${this.n(shape.y)}`, `text="${shape.text}"`]; }
  public visitGroup(shape: Group): string[] { return [`children=${shape.getChildren().length}`]; }
  private n(value: number): string { return NumberDisplay.format(value); }
}


import type { Circle } from "../domain/shapes/Circle.js";
import type { Ellipse } from "../domain/shapes/Ellipse.js";
import type { Group } from "../domain/shapes/Group.js";
import type { Line } from "../domain/shapes/Line.js";
import type { Rect } from "../domain/shapes/Rect.js";
import type { ShapeVisitor } from "../domain/shapes/ShapeVisitor.js";
import type { TextShape } from "../domain/shapes/TextShape.js";

export class ShapePositionVisitor implements ShapeVisitor<readonly [number, number] | null> {
  public visitRect(shape: Rect): readonly [number, number] { return [shape.x, shape.y]; }
  public visitCircle(shape: Circle): readonly [number, number] { return [shape.cx, shape.cy]; }
  public visitEllipse(shape: Ellipse): readonly [number, number] { return [shape.cx, shape.cy]; }
  public visitLine(_shape: Line): null { return null; }
  public visitText(shape: TextShape): readonly [number, number] { return [shape.x, shape.y]; }
  public visitGroup(_shape: Group): null { return null; }
}


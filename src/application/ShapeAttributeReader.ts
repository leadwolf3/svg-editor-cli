import type { Circle } from "../domain/shapes/Circle.js";
import type { Ellipse } from "../domain/shapes/Ellipse.js";
import type { Group } from "../domain/shapes/Group.js";
import type { Line } from "../domain/shapes/Line.js";
import type { Rect } from "../domain/shapes/Rect.js";
import type { Shape } from "../domain/shapes/Shape.js";
import type { ShapeVisitor } from "../domain/shapes/ShapeVisitor.js";
import type { TextShape } from "../domain/shapes/TextShape.js";

export class ShapeAttributeReader implements ShapeVisitor<string | undefined> {
  public constructor(private readonly attribute: string) {}

  public visitRect(shape: Rect): string | undefined {
    return this.common(shape) ?? ({ x: shape.x, y: shape.y, width: shape.width, height: shape.height } as const)[this.attribute as "x"]?.toString();
  }

  public visitCircle(shape: Circle): string | undefined {
    return this.common(shape) ?? ({ cx: shape.cx, cy: shape.cy, r: shape.radius } as const)[this.attribute as "cx"]?.toString();
  }

  public visitEllipse(shape: Ellipse): string | undefined {
    return this.common(shape) ?? ({ cx: shape.cx, cy: shape.cy, rx: shape.rx, ry: shape.ry } as const)[this.attribute as "cx"]?.toString();
  }

  public visitLine(shape: Line): string | undefined {
    return this.common(shape) ?? ({ x1: shape.x1, y1: shape.y1, x2: shape.x2, y2: shape.y2 } as const)[this.attribute as "x1"]?.toString();
  }

  public visitText(shape: TextShape): string | undefined {
    if (this.attribute === "text") return shape.text;
    return this.common(shape) ?? ({ x: shape.x, y: shape.y } as const)[this.attribute as "x"]?.toString();
  }

  public visitGroup(shape: Group): string | undefined { return this.common(shape); }

  private common(shape: Shape): string | undefined {
    return shape.getCommonAttributes().get(this.attribute);
  }
}


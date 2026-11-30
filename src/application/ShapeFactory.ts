import { EditorError } from "../domain/EditorError.js";
import { NumericValue } from "../domain/NumericValue.js";
import { Circle } from "../domain/shapes/Circle.js";
import { Ellipse } from "../domain/shapes/Ellipse.js";
import { Group } from "../domain/shapes/Group.js";
import { Line } from "../domain/shapes/Line.js";
import { Rect } from "../domain/shapes/Rect.js";
import type { Shape } from "../domain/shapes/Shape.js";
import { TextShape } from "../domain/shapes/TextShape.js";

export class ShapeFactory {
  public create(type: string, id: string, parameters: readonly string[]): Shape {
    switch (type) {
      case "rect": return this.createRect(id, parameters);
      case "circle": return this.createCircle(id, parameters);
      case "ellipse": return this.createEllipse(id, parameters);
      case "line": return this.createLine(id, parameters);
      case "text": return this.createText(id, parameters);
      case "g": return this.createGroup(id, parameters);
      default: throw new EditorError(`unknown shape type: ${type} (is the plugin loaded?)`);
    }
  }

  private createRect(id: string, values: readonly string[]): Rect {
    this.expectRange("rect", values, 4, 5);
    const shape = new Rect(id, this.number(values[0]), this.number(values[1]), this.number(values[2]), this.number(values[3]));
    if (values[4] !== undefined) shape.setAttribute("fill", values[4]);
    return shape;
  }

  private createCircle(id: string, values: readonly string[]): Circle {
    this.expectRange("circle", values, 3, 4);
    const shape = new Circle(id, this.number(values[0]), this.number(values[1]), this.number(values[2]));
    if (values[3] !== undefined) shape.setAttribute("fill", values[3]);
    return shape;
  }

  private createEllipse(id: string, values: readonly string[]): Ellipse {
    this.expectRange("ellipse", values, 4, 5);
    const shape = new Ellipse(id, this.number(values[0]), this.number(values[1]), this.number(values[2]), this.number(values[3]));
    if (values[4] !== undefined) shape.setAttribute("fill", values[4]);
    return shape;
  }

  private createLine(id: string, values: readonly string[]): Line {
    this.expectRange("line", values, 4, 5);
    const shape = new Line(id, this.number(values[0]), this.number(values[1]), this.number(values[2]), this.number(values[3]));
    if (values[4] !== undefined) shape.setAttribute("stroke", values[4]);
    return shape;
  }

  private createText(id: string, values: readonly string[]): TextShape {
    this.expectRange("text", values, 3, 3);
    return new TextShape(id, this.number(values[0]), this.number(values[1]), values[2]!);
  }

  private createGroup(id: string, values: readonly string[]): Group {
    this.expectRange("g", values, 0, 0);
    return new Group(id);
  }

  private number(value: string | undefined): number {
    return NumericValue.parse(value ?? "", "number");
  }

  private expectRange(type: string, values: readonly string[], minimum: number, maximum: number): void {
    if (values.length < minimum || values.length > maximum) {
      throw new EditorError(`invalid arguments for create ${type}`);
    }
  }
}


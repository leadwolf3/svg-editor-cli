import { EditorError } from "./EditorError.js";
import { NumericValue } from "./NumericValue.js";
import { Circle } from "./shapes/Circle.js";
import { Ellipse } from "./shapes/Ellipse.js";
import { Group } from "./shapes/Group.js";
import { Line } from "./shapes/Line.js";
import { Rect } from "./shapes/Rect.js";
import type { Shape } from "./shapes/Shape.js";
import { TextShape } from "./shapes/TextShape.js";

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

  public createFromAttributes(
    type: string,
    id: string,
    attributes: ReadonlyMap<string, string>,
    textContent: string,
  ): Shape {
    const required = (name: string): string => {
      const value = attributes.get(name);
      if (value === undefined || value === "") {
        throw new EditorError(`missing attribute ${name} on <${type}>`);
      }
      return value;
    };

    let parameters: readonly string[];
    switch (type) {
      case "rect": parameters = [required("x"), required("y"), required("width"), required("height")]; break;
      case "circle": parameters = [required("cx"), required("cy"), required("r")]; break;
      case "ellipse": parameters = [required("cx"), required("cy"), required("rx"), required("ry")]; break;
      case "line": parameters = [required("x1"), required("y1"), required("x2"), required("y2")]; break;
      case "text": parameters = [required("x"), required("y"), textContent]; break;
      case "g": parameters = []; break;
      default: throw new EditorError(`unsupported SVG element: ${type}`);
    }

    const shape = this.create(type, id, parameters);
    for (const common of ["fill", "stroke", "stroke-width"] as const) {
      const value = attributes.get(common);
      if (value !== undefined && value !== "") shape.setAttribute(common, value);
    }
    return shape;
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


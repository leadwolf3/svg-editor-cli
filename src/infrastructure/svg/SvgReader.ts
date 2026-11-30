import { readFileSync } from "node:fs";
import { DOMParser } from "@xmldom/xmldom";
import { EditorError } from "../../domain/EditorError.js";
import { NumericValue } from "../../domain/NumericValue.js";
import { ShapeFactory } from "../../domain/ShapeFactory.js";
import { SvgDocument } from "../../domain/SvgDocument.js";
import type { Group } from "../../domain/shapes/Group.js";
import type { Shape } from "../../domain/shapes/Shape.js";
import { SvgReadResult } from "./SvgReadResult.js";

export class SvgReader {
  readonly #factory: ShapeFactory;
  readonly #counters = new Map<string, number>();
  readonly #reservedIds = new Set<string>();
  readonly #warnings: string[] = [];

  public constructor(factory = new ShapeFactory()) {
    this.#factory = factory;
  }

  public read(filePath: string): SvgReadResult {
    let xml: string;
    try {
      xml = readFileSync(filePath, "utf8");
    } catch {
      throw new EditorError(`cannot read file: ${filePath}`);
    }
    return this.parse(xml);
  }

  public parse(xml: string): SvgReadResult {
    this.#counters.clear();
    this.#reservedIds.clear();
    this.#warnings.length = 0;
    const parseErrors: string[] = [];
    const dom = new DOMParser({
      errorHandler: {
        warning: () => undefined,
        error: (message) => parseErrors.push(message),
        fatalError: (message) => parseErrors.push(message),
      },
    }).parseFromString(xml, "image/svg+xml");

    if (parseErrors.length > 0 || !dom.documentElement) {
      throw new EditorError("invalid SVG document");
    }
    const root = dom.documentElement;
    if (this.tagName(root) !== "svg") throw new EditorError("invalid SVG document");

    const width = this.dimension(root.getAttribute("width"));
    const height = this.dimension(root.getAttribute("height"));
    const document = new SvgDocument(width, height);
    this.collectExplicitIds(root);
    this.readChildren(root, document, null);
    return new SvgReadResult(document, [...this.#warnings]);
  }

  private readChildren(element: Element, document: SvgDocument, parent: Group | null): void {
    for (let index = 0; index < element.childNodes.length; index += 1) {
      const node = element.childNodes.item(index);
      if (!node || node.nodeType !== 1) continue;
      const childElement = node as Element;
      const shape = this.readShape(childElement, document);
      document.add(shape, parent);
      if (shape.kind === "g") this.readChildren(childElement, document, shape as Group);
    }
  }

  private readShape(element: Element, document: SvgDocument): Shape {
    const type = this.tagName(element);
    if (!["rect", "circle", "ellipse", "line", "text", "g"].includes(type)) {
      throw new EditorError(`unsupported SVG element: ${type}`);
    }
    const id = this.readId(element, type, document);
    const parameters = this.parameters(type, element);
    const shape = this.#factory.create(type, id, parameters);
    for (const attribute of ["fill", "stroke", "stroke-width"] as const) {
      const value = element.getAttribute(attribute);
      if (value !== null && value !== "") shape.setAttribute(attribute, value);
    }
    return shape;
  }

  private parameters(type: string, element: Element): string[] {
    const attribute = (name: string): string => {
      const value = element.getAttribute(name);
      if (value === null || value === "") throw new EditorError(`missing attribute ${name} on <${type}>`);
      return value;
    };
    switch (type) {
      case "rect": return [attribute("x"), attribute("y"), attribute("width"), attribute("height")];
      case "circle": return [attribute("cx"), attribute("cy"), attribute("r")];
      case "ellipse": return [attribute("cx"), attribute("cy"), attribute("rx"), attribute("ry")];
      case "line": return [attribute("x1"), attribute("y1"), attribute("x2"), attribute("y2")];
      case "text": return [attribute("x"), attribute("y"), element.textContent ?? ""];
      case "g": return [];
      default: throw new EditorError(`unsupported SVG element: ${type}`);
    }
  }

  private readId(element: Element, tag: string, document: SvgDocument): string {
    const existing = element.getAttribute("id");
    if (existing !== null && existing !== "") return existing;
    let sequence = this.#counters.get(tag) ?? 0;
    let candidate: string;
    do {
      sequence += 1;
      candidate = `${tag}${sequence}`;
    } while (this.#reservedIds.has(candidate) || document.find(candidate));
    this.#counters.set(tag, sequence);
    this.#reservedIds.add(candidate);
    this.#warnings.push(`warning: assigned id ${candidate} to unnamed <${tag}>`);
    return candidate;
  }

  private dimension(value: string | null): number {
    const normalized = (value ?? "").trim().replace(/px$/i, "");
    return NumericValue.parse(normalized, "canvas dimension");
  }

  private tagName(element: Element): string {
    return (element.localName || element.tagName).split(":").at(-1) ?? element.tagName;
  }

  private collectExplicitIds(element: Element): void {
    for (let index = 0; index < element.childNodes.length; index += 1) {
      const node = element.childNodes.item(index);
      if (!node || node.nodeType !== 1) continue;
      const child = node as Element;
      const id = child.getAttribute("id");
      if (id !== null && id !== "") {
        if (this.#reservedIds.has(id)) throw new EditorError(`id already exists: ${id}`);
        this.#reservedIds.add(id);
      }
      this.collectExplicitIds(child);
    }
  }
}


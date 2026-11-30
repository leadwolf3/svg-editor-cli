import type { EditorSession } from "../EditorSession.js";
import { ShapeAttributeReader } from "../ShapeAttributeReader.js";
import { SnapshotCommand } from "./SnapshotCommand.js";

export class SetCommand extends SnapshotCommand {
  #kind = "shape";
  #previousValue: string | undefined;

  public constructor(
    session: EditorSession,
    private readonly id: string,
    private readonly attribute: string,
    private readonly value: string,
  ) { super(session); }

  protected perform(): string {
    const shape = this.session.requireDocument().requireShape(this.id);
    this.#kind = shape.kind;
    this.#previousValue = shape.accept(new ShapeAttributeReader(this.attribute));
    shape.setAttribute(this.attribute, this.value);
    return `${this.#kind}#${this.id} updated: ${this.attribute}="${this.value}"`;
  }

  protected undoMessage(): string {
    return this.#previousValue === undefined
      ? `${this.#kind}#${this.id} restored without ${this.attribute}`
      : `${this.#kind}#${this.id} updated: ${this.attribute}="${this.#previousValue}"`;
  }
}


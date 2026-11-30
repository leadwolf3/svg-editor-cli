import type { EditorSession } from "../EditorSession.js";
import { SnapshotCommand } from "./SnapshotCommand.js";

export class SetCommand extends SnapshotCommand {
  #kind = "shape";

  public constructor(
    session: EditorSession,
    private readonly id: string,
    private readonly attribute: string,
    private readonly value: string,
  ) { super(session); }

  protected perform(): string {
    const shape = this.session.requireDocument().requireShape(this.id);
    this.#kind = shape.kind;
    shape.setAttribute(this.attribute, this.value);
    return `${this.#kind}#${this.id} updated: ${this.attribute}="${this.value}"`;
  }

  protected undoMessage(): string { return `${this.#kind}#${this.id} update undone`; }
}


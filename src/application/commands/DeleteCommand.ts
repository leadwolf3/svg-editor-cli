import type { EditorSession } from "../EditorSession.js";
import { SnapshotCommand } from "./SnapshotCommand.js";

export class DeleteCommand extends SnapshotCommand {
  #kind = "shape";
  #parent = "svg";

  public constructor(session: EditorSession, private readonly id: string) { super(session); }

  protected perform(): string {
    const shape = this.session.requireDocument().requireShape(this.id);
    this.#kind = shape.kind;
    this.#parent = shape.parent ? `g#${shape.parent.id}` : "svg";
    this.session.requireDocument().delete(this.id);
    return `${this.#kind}#${this.id} deleted`;
  }

  protected undoMessage(): string { return `${this.#kind}#${this.id} restored into ${this.#parent}`; }
}


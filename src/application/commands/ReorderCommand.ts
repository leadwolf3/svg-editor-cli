import type { EditorSession } from "../EditorSession.js";
import { SnapshotCommand } from "./SnapshotCommand.js";

export type ReorderDirection = "front" | "back";

export class ReorderCommand extends SnapshotCommand {
  #kind = "shape";

  public constructor(session: EditorSession, private readonly id: string, private readonly direction: ReorderDirection) { super(session); }

  protected perform(): string {
    const document = this.session.requireDocument();
    this.#kind = document.requireShape(this.id).kind;
    if (this.direction === "front") document.bringToFront(this.id);
    else document.sendToBack(this.id);
    return `${this.#kind}#${this.id} moved to ${this.direction}`;
  }

  protected undoMessage(): string { return `${this.#kind}#${this.id} z-order restored`; }
}


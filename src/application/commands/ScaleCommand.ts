import { EditorError } from "../../domain/EditorError.js";
import type { EditorSession } from "../EditorSession.js";
import { SnapshotCommand } from "./SnapshotCommand.js";

export class ScaleCommand extends SnapshotCommand {
  #kind = "shape";

  public constructor(session: EditorSession, private readonly id: string, private readonly factor: number) { super(session); }

  protected perform(): string {
    if (!Number.isFinite(this.factor) || this.factor <= 0) {
      throw new EditorError("scale factor must be positive");
    }
    const shape = this.session.requireDocument().requireShape(this.id);
    this.#kind = shape.kind;
    shape.scale(this.factor);
    return `${this.#kind}#${this.id} scaled by ${this.factor}`;
  }

  protected undoMessage(): string { return `${this.#kind}#${this.id} scale undone`; }
}


import type { EditorSession } from "../EditorSession.js";
import { SnapshotCommand } from "./SnapshotCommand.js";

export class MoveCommand extends SnapshotCommand {
  #kind = "shape";

  public constructor(
    session: EditorSession,
    private readonly id: string,
    private readonly dx: number,
    private readonly dy: number,
  ) { super(session); }

  protected perform(): string {
    const shape = this.session.requireDocument().requireShape(this.id);
    this.#kind = shape.kind;
    shape.move(this.dx, this.dy);
    return `${this.#kind}#${this.id} moved by (${this.dx},${this.dy})`;
  }

  protected undoMessage(): string {
    return `${this.#kind}#${this.id} moved back by (${-this.dx},${-this.dy})`;
  }
}


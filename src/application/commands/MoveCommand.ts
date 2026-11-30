import type { EditorSession } from "../EditorSession.js";
import { ShapePositionVisitor } from "../ShapePositionVisitor.js";
import { SnapshotCommand } from "./SnapshotCommand.js";

export class MoveCommand extends SnapshotCommand {
  #kind = "shape";
  #before: readonly [number, number] | null = null;

  public constructor(
    session: EditorSession,
    private readonly id: string,
    private readonly dx: number,
    private readonly dy: number,
  ) { super(session); }

  protected perform(): string {
    const shape = this.session.requireDocument().requireShape(this.id);
    this.#kind = shape.kind;
    this.#before = shape.accept(new ShapePositionVisitor());
    shape.move(this.dx, this.dy);
    const after = shape.accept(new ShapePositionVisitor());
    if (after) return `${this.#kind}#${this.id} moved to (${after[0]},${after[1]})`;
    return `${this.#kind}#${this.id} moved by (${this.dx},${this.dy})`;
  }

  protected undoMessage(): string {
    if (this.#before) return `${this.#kind}#${this.id} moved back to (${this.#before[0]},${this.#before[1]})`;
    return `${this.#kind}#${this.id} moved back by (${-this.dx},${-this.dy})`;
  }
}


import type { Group } from "../../domain/shapes/Group.js";
import type { ShapeFactory } from "../../domain/ShapeFactory.js";
import type { EditorSession } from "../EditorSession.js";
import { SnapshotCommand } from "./SnapshotCommand.js";

export class CreateCommand extends SnapshotCommand {
  public constructor(
    session: EditorSession,
    private readonly factory: ShapeFactory,
    private readonly type: string,
    private readonly id: string,
    private readonly parameters: readonly string[],
    private readonly parentId: string | null,
  ) { super(session); }

  protected perform(): string {
    const document = this.session.requireDocument();
    const parent: Group | null = this.parentId ? document.requireContainer(this.parentId) : null;
    const shape = this.factory.create(this.type, this.id, this.parameters);
    document.add(shape, parent);
    return this.parentId
      ? `${shape.kind}#${shape.id} created in g#${this.parentId}`
      : `${shape.kind}#${shape.id} created`;
  }

  protected undoMessage(): string { return `${this.type}#${this.id} creation undone`; }
}


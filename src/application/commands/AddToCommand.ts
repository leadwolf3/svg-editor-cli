import type { EditorSession } from "../EditorSession.js";
import { SnapshotCommand } from "./SnapshotCommand.js";

export class AddToCommand extends SnapshotCommand {
  public constructor(session: EditorSession, private readonly groupId: string, private readonly shapeId: string) { super(session); }

  protected perform(): string {
    this.session.requireDocument().addTo(this.groupId, this.shapeId);
    return `${this.shapeId} added to g#${this.groupId}`;
  }

  protected undoMessage(): string { return `addto g#${this.groupId} undone`; }
}


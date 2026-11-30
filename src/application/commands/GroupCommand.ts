import type { EditorSession } from "../EditorSession.js";
import { SnapshotCommand } from "./SnapshotCommand.js";

export class GroupCommand extends SnapshotCommand {
  public constructor(session: EditorSession, private readonly newId: string, private readonly ids: readonly string[]) { super(session); }

  protected perform(): string {
    this.session.requireDocument().group(this.newId, this.ids);
    return `g#${this.newId} created with ${this.ids.length} children`;
  }

  protected undoMessage(): string { return `g#${this.newId} grouping undone`; }
}


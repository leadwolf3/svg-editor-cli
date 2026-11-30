import type { EditorSession } from "../EditorSession.js";
import { SnapshotCommand } from "./SnapshotCommand.js";

export class UngroupCommand extends SnapshotCommand {
  public constructor(session: EditorSession, private readonly id: string) { super(session); }

  protected perform(): string {
    const children = this.session.requireDocument().ungroup(this.id);
    return `g#${this.id} ungrouped (${children.length} children promoted)`;
  }

  protected undoMessage(): string { return `g#${this.id} restored`; }
}


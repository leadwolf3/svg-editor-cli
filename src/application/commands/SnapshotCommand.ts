import type { SvgDocument } from "../../domain/SvgDocument.js";
import type { EditorSession } from "../EditorSession.js";
import type { Command } from "./Command.js";

export abstract class SnapshotCommand implements Command {
  readonly #session: EditorSession;
  #before: SvgDocument | null = null;
  #after: SvgDocument | null = null;
  #executeMessage = "";

  protected constructor(session: EditorSession) {
    this.#session = session;
  }

  protected get session(): EditorSession { return this.#session; }

  public execute(): string {
    const before = this.#session.requireDocument().clone();
    try {
      this.#executeMessage = this.perform();
      this.#before = before;
      this.#after = this.#session.requireDocument().clone();
      return this.#executeMessage;
    } catch (error) {
      this.#session.restoreDocument(before);
      throw error;
    }
  }

  public undo(): string {
    if (!this.#before) throw new Error("command has not been executed");
    this.#session.restoreDocument(this.#before.clone());
    return this.undoMessage();
  }

  public redo(): string {
    if (!this.#after) throw new Error("command has not been executed");
    this.#session.restoreDocument(this.#after.clone());
    return this.#executeMessage;
  }

  protected abstract perform(): string;
  protected abstract undoMessage(): string;
}


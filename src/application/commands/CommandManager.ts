import { EditorError } from "../../domain/EditorError.js";
import type { Command } from "./Command.js";

export class CommandManager {
  readonly #undoStack: Command[] = [];
  readonly #redoStack: Command[] = [];
  #historyLocked = false;

  public execute(command: Command): string {
    const output = command.execute();
    this.#undoStack.push(command);
    this.#redoStack.length = 0;
    this.#historyLocked = false;
    return output;
  }

  public undo(): string {
    this.assertUnlocked();
    const command = this.#undoStack.pop();
    if (!command) throw new EditorError("nothing to undo");
    const output = command.undo();
    this.#redoStack.push(command);
    return output;
  }

  public redo(): string {
    this.assertUnlocked();
    const command = this.#redoStack.pop();
    if (!command) throw new EditorError("nothing to redo");
    const output = command.redo();
    this.#undoStack.push(command);
    return output;
  }

  public lockAfterIo(): void {
    this.#undoStack.length = 0;
    this.#redoStack.length = 0;
    this.#historyLocked = true;
  }

  private assertUnlocked(): void {
    if (this.#historyLocked) throw new EditorError("undo not allowed after io command");
  }
}


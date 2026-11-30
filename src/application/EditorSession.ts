import { EditorError } from "../domain/EditorError.js";
import { SvgDocument } from "../domain/SvgDocument.js";

export class EditorSession {
  #document: SvgDocument | null = null;
  #sourcePath: string | null = null;

  public hasDocument(): boolean { return this.#document !== null; }

  public requireDocument(): SvgDocument {
    if (!this.#document) {
      throw new EditorError("no document. use 'init' or 'read' first");
    }
    return this.#document;
  }

  public setDocument(document: SvgDocument, sourcePath: string | null = null): void {
    this.#document = document;
    this.#sourcePath = sourcePath;
  }

  public restoreDocument(document: SvgDocument): void {
    this.#document = document;
  }

  public get sourcePath(): string | null { return this.#sourcePath; }
  public set sourcePath(path: string | null) { this.#sourcePath = path; }
}


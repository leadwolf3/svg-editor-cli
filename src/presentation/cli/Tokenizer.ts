import { EditorError } from "../../domain/EditorError.js";

export class Tokenizer {
  public tokenize(line: string): string[] {
    const trimmed = line.trim();
    if (trimmed.length === 0 || trimmed.startsWith("#")) return [];

    const tokens: string[] = [];
    let current = "";
    let quoted = false;
    let tokenStarted = false;

    for (let index = 0; index < line.length; index += 1) {
      const character = line[index]!;
      if (quoted) {
        if (character === '"') {
          quoted = false;
          tokenStarted = true;
        } else if (character === "\\" && (line[index + 1] === '"' || line[index + 1] === "\\")) {
          current += line[index + 1];
          index += 1;
        } else {
          current += character;
        }
        continue;
      }

      if (character === '"') {
        quoted = true;
        tokenStarted = true;
      } else if (/\s/.test(character)) {
        if (tokenStarted || current.length > 0) {
          tokens.push(current);
          current = "";
          tokenStarted = false;
        }
      } else {
        current += character;
        tokenStarted = true;
      }
    }

    if (quoted) throw new EditorError("unterminated quoted argument");
    if (tokenStarted || current.length > 0) tokens.push(current);
    return tokens;
  }
}


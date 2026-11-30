import { AddToCommand } from "../../application/commands/AddToCommand.js";
import { CommandManager } from "../../application/commands/CommandManager.js";
import { CreateCommand } from "../../application/commands/CreateCommand.js";
import { DeleteCommand } from "../../application/commands/DeleteCommand.js";
import { GroupCommand } from "../../application/commands/GroupCommand.js";
import { MoveCommand } from "../../application/commands/MoveCommand.js";
import { ReorderCommand } from "../../application/commands/ReorderCommand.js";
import { ScaleCommand } from "../../application/commands/ScaleCommand.js";
import { SetCommand } from "../../application/commands/SetCommand.js";
import { UngroupCommand } from "../../application/commands/UngroupCommand.js";
import { EditorSession } from "../../application/EditorSession.js";
import { EditorError } from "../../domain/EditorError.js";
import { NumericValue } from "../../domain/NumericValue.js";
import { ShapeFactory } from "../../domain/ShapeFactory.js";
import { SvgDocument } from "../../domain/SvgDocument.js";
import { SvgReader } from "../../infrastructure/svg/SvgReader.js";
import { SvgWriter } from "../../infrastructure/svg/SvgWriter.js";
import { HelpRenderer } from "../HelpRenderer.js";
import { NumberDisplay } from "../NumberDisplay.js";
import { ShowRenderer } from "../ShowRenderer.js";
import { TreeRenderer } from "../TreeRenderer.js";
import { Tokenizer } from "./Tokenizer.js";

type Handler = (arguments_: readonly string[]) => string[];

export class CliApplication {
  readonly #session = new EditorSession();
  readonly #history = new CommandManager();
  readonly #factory = new ShapeFactory();
  readonly #reader = new SvgReader(this.#factory);
  readonly #writer = new SvgWriter();
  readonly #tokenizer = new Tokenizer();
  readonly #tree = new TreeRenderer();
  readonly #show = new ShowRenderer();
  readonly #help = new HelpRenderer();
  readonly #handlers = new Map<string, Handler>();

  public constructor() {
    this.#handlers.set("init", (args) => this.init(args));
    this.#handlers.set("read", (args) => this.read(args));
    this.#handlers.set("save", (args) => this.save(args));
    this.#handlers.set("canvas", (args) => this.canvas(args));
    this.#handlers.set("create", (args) => this.create(args));
    this.#handlers.set("delete", (args) => this.delete(args));
    this.#handlers.set("move", (args) => this.move(args));
    this.#handlers.set("scale", (args) => this.scale(args));
    this.#handlers.set("set", (args) => this.set(args));
    this.#handlers.set("group", (args) => this.group(args));
    this.#handlers.set("ungroup", (args) => this.ungroup(args));
    this.#handlers.set("addto", (args) => this.addTo(args));
    this.#handlers.set("front", (args) => this.reorder(args, "front"));
    this.#handlers.set("back", (args) => this.reorder(args, "back"));
    this.#handlers.set("tree", (args) => this.renderTree(args));
    this.#handlers.set("show", (args) => this.renderShow(args));
    this.#handlers.set("help", (args) => this.renderHelp(args));
    this.#handlers.set("undo", (args) => this.undo(args));
    this.#handlers.set("redo", (args) => this.redo(args));
  }

  public processLine(line: string): string[] {
    try {
      const tokens = this.#tokenizer.tokenize(line);
      if (tokens.length === 0) return [];
      const name = tokens[0]!;
      const handler = this.#handlers.get(name);
      if (!handler) throw new EditorError(`unknown command: ${name}`);
      return handler(tokens.slice(1));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return [`error: ${message}`];
    }
  }

  private init(args: readonly string[]): string[] {
    if (args.length !== 0 && args.length !== 2) this.usage("init [w] [h]");
    const width = args.length === 2 ? this.number(args[0]) : 800;
    const height = args.length === 2 ? this.number(args[1]) : 600;
    this.#session.setDocument(new SvgDocument(width, height));
    this.#history.lockAfterIo();
    return [`canvas ${this.n(width)}x${this.n(height)} created`];
  }

  private read(args: readonly string[]): string[] {
    this.exact(args, 1, "read <file.svg>");
    const path = args[0]!;
    const result = this.#reader.read(path);
    this.#session.setDocument(result.document, path);
    this.#history.lockAfterIo();
    return [...result.warnings, `read ${path} (${result.document.countElements()} elements)`];
  }

  private save(args: readonly string[]): string[] {
    if (args.length > 1) this.usage("save [file.svg]");
    const document = this.#session.requireDocument();
    const path = args[0] ?? this.#session.sourcePath;
    if (!path) throw new EditorError("no file path. use 'save <file.svg>'");
    this.#writer.write(document, path);
    this.#session.sourcePath = path;
    this.#history.lockAfterIo();
    return [`saved to ${path} (${document.countElements()} elements)`];
  }

  private canvas(args: readonly string[]): string[] {
    const document = this.#session.requireDocument();
    if (args.length === 0) return [`canvas ${this.n(document.width)}x${this.n(document.height)}`];
    this.exact(args, 2, "canvas [w] [h]");
    document.resize(this.number(args[0]), this.number(args[1]));
    this.#history.lockAfterIo();
    return [`canvas resized to ${this.n(document.width)}x${this.n(document.height)}`];
  }

  private create(args: readonly string[]): string[] {
    if (args.length < 2) this.usage("create <type> <id> [params...] [in <containerId>]");
    const type = args[0]!;
    const id = args[1]!;
    let parameters = args.slice(2);
    let parentId: string | null = null;
    if (parameters.length >= 2 && parameters.at(-2) === "in") {
      parentId = parameters.at(-1)!;
      parameters = parameters.slice(0, -2);
    }
    return [this.#history.execute(new CreateCommand(this.#session, this.#factory, type, id, parameters, parentId))];
  }

  private delete(args: readonly string[]): string[] {
    this.exact(args, 1, "delete <id>");
    return [this.#history.execute(new DeleteCommand(this.#session, args[0]!))];
  }

  private move(args: readonly string[]): string[] {
    this.exact(args, 3, "move <id> <dx> <dy>");
    return [this.#history.execute(new MoveCommand(this.#session, args[0]!, this.number(args[1]), this.number(args[2])))];
  }

  private scale(args: readonly string[]): string[] {
    this.exact(args, 2, "scale <id> <factor>");
    return [this.#history.execute(new ScaleCommand(this.#session, args[0]!, this.number(args[1])))];
  }

  private set(args: readonly string[]): string[] {
    this.exact(args, 3, "set <id> <attr> <value>");
    return [this.#history.execute(new SetCommand(this.#session, args[0]!, args[1]!, args[2]!))];
  }

  private group(args: readonly string[]): string[] {
    if (args.length < 3) this.usage("group <newGid> <id1> <id2>...");
    return [this.#history.execute(new GroupCommand(this.#session, args[0]!, args.slice(1)))];
  }

  private ungroup(args: readonly string[]): string[] {
    this.exact(args, 1, "ungroup <gid>");
    return [this.#history.execute(new UngroupCommand(this.#session, args[0]!))];
  }

  private addTo(args: readonly string[]): string[] {
    this.exact(args, 2, "addto <gid> <id>");
    return [this.#history.execute(new AddToCommand(this.#session, args[0]!, args[1]!))];
  }

  private reorder(args: readonly string[], direction: "front" | "back"): string[] {
    this.exact(args, 1, `${direction} <id>`);
    return [this.#history.execute(new ReorderCommand(this.#session, args[0]!, direction))];
  }

  private renderTree(args: readonly string[]): string[] {
    if (args.length > 1) this.usage("tree [id]");
    return this.#tree.render(this.#session.requireDocument(), args[0]);
  }

  private renderShow(args: readonly string[]): string[] {
    this.exact(args, 1, "show <id>");
    return this.#show.render(this.#session.requireDocument(), args[0]!);
  }

  private renderHelp(args: readonly string[]): string[] {
    this.exact(args, 0, "help");
    return this.#help.render();
  }

  private undo(args: readonly string[]): string[] {
    this.exact(args, 0, "undo");
    this.#session.requireDocument();
    return [this.#history.undo()];
  }

  private redo(args: readonly string[]): string[] {
    this.exact(args, 0, "redo");
    this.#session.requireDocument();
    return [this.#history.redo()];
  }

  private exact(args: readonly string[], count: number, syntax: string): void {
    if (args.length !== count) this.usage(syntax);
  }

  private usage(syntax: string): never { throw new EditorError(`usage: ${syntax}`); }
  private number(value: string | undefined): number { return NumericValue.parse(value ?? "", "number"); }
  private n(value: number): string { return NumberDisplay.format(value); }
}


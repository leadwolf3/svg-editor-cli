import { describe, expect, it } from "vitest";
import { CommandManager } from "../../src/application/commands/CommandManager.js";
import { CreateCommand } from "../../src/application/commands/CreateCommand.js";
import { GroupCommand } from "../../src/application/commands/GroupCommand.js";
import { MoveCommand } from "../../src/application/commands/MoveCommand.js";
import { SetCommand } from "../../src/application/commands/SetCommand.js";
import { EditorSession } from "../../src/application/EditorSession.js";
import { ShapeFactory } from "../../src/application/ShapeFactory.js";
import { SvgDocument } from "../../src/domain/SvgDocument.js";
import { Group } from "../../src/domain/shapes/Group.js";
import { Rect } from "../../src/domain/shapes/Rect.js";

describe("CommandManager", () => {
  it("undoes and redoes a command using snapshots", () => {
    const session = new EditorSession();
    session.setDocument(new SvgDocument());
    const manager = new CommandManager();
    const factory = new ShapeFactory();

    manager.execute(new CreateCommand(session, factory, "rect", "r1", ["10", "20", "30", "40"], null));
    expect(session.requireDocument().find("r1")).toBeInstanceOf(Rect);

    manager.undo();
    expect(session.requireDocument().find("r1")).toBeUndefined();

    manager.redo();
    expect(session.requireDocument().find("r1")).toBeInstanceOf(Rect);
  });

  it("treats a multi-shape group as one undo unit", () => {
    const session = new EditorSession();
    const document = new SvgDocument();
    document.add(new Rect("a", 0, 0, 1, 1));
    document.add(new Rect("b", 0, 0, 1, 1));
    session.setDocument(document);
    const manager = new CommandManager();

    manager.execute(new GroupCommand(session, "g1", ["a", "b"]));
    expect(session.requireDocument().find("g1")).toBeInstanceOf(Group);
    manager.undo();
    expect(session.requireDocument().getRoots().map((shape) => shape.id)).toEqual(["a", "b"]);
  });

  it("rolls a failed command back without entering history", () => {
    const session = new EditorSession();
    const document = new SvgDocument();
    document.add(new Rect("r1", 1, 2, 3, 4));
    session.setDocument(document);
    const manager = new CommandManager();

    expect(() => manager.execute(new SetCommand(session, "r1", "bogus", "value")))
      .toThrow("unknown attribute: bogus");
    const rect = session.requireDocument().requireShape("r1") as Rect;
    expect([rect.x, rect.y, rect.width, rect.height]).toEqual([1, 2, 3, 4]);
    expect(() => manager.undo()).toThrow("nothing to undo");
  });

  it("clears redo after a new successful edit", () => {
    const session = new EditorSession();
    const document = new SvgDocument();
    document.add(new Rect("r1", 0, 0, 1, 1));
    session.setDocument(document);
    const manager = new CommandManager();

    manager.execute(new MoveCommand(session, "r1", 1, 0));
    manager.undo();
    manager.execute(new MoveCommand(session, "r1", 2, 0));
    expect(() => manager.redo()).toThrow("nothing to redo");
  });

  it("locks old history at an IO boundary and unlocks on the next edit", () => {
    const session = new EditorSession();
    const document = new SvgDocument();
    document.add(new Rect("r1", 0, 0, 1, 1));
    session.setDocument(document);
    const manager = new CommandManager();

    manager.execute(new MoveCommand(session, "r1", 1, 0));
    manager.lockAfterIo();
    expect(() => manager.undo()).toThrow("undo not allowed after io command");
    manager.execute(new MoveCommand(session, "r1", 2, 0));
    expect(() => manager.undo()).not.toThrow();
  });
});


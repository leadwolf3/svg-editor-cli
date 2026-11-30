import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { CliApplication } from "../../src/presentation/cli/CliApplication.js";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

describe("CLI application", () => {
  it("runs the representative create, group, edit and history flow", () => {
    const cli = new CliApplication();
    expect(cli.processLine("init 800 600")).toEqual(["canvas 800x600 created"]);
    cli.processLine("create rect bg 0 0 800 600 #ffffff");
    cli.processLine('create text title 20 40 "My Diagram"');
    cli.processLine("create circle c1 100 100 20 red");
    cli.processLine("create rect box 200 80 60 60 #3366ff");
    expect(cli.processLine("group markers c1 box")).toEqual(["g#markers created with 2 children"]);

    expect(cli.processLine("tree")).toEqual([
      "svg (800x600)",
      "├── rect#bg  x=0 y=0 w=800 h=600 fill=#ffffff",
      "├── text#title  (20,40) \"My Diagram\"",
      "└── g#markers",
      "    ├── circle#c1  cx=100 cy=100 r=20 fill=red",
      "    └── rect#box  x=200 y=80 w=60 h=60 fill=#3366ff",
    ]);

    cli.processLine("move c1 30 0");
    expect(cli.processLine("tree c1")[0]).toContain("cx=130");
    cli.processLine("undo");
    expect(cli.processLine("tree c1")[0]).toContain("cx=100");
    cli.processLine("redo");
    expect(cli.processLine("tree c1")[0]).toContain("cx=130");
  });

  it("supports top-down nesting with the in suffix", () => {
    const cli = new CliApplication();
    cli.processLine("init");
    cli.processLine("create g flowchart");
    cli.processLine("create g node1 in flowchart");
    expect(cli.processLine("create rect start 120 100 160 60 #4a90d9 in node1"))
      .toEqual(["rect#start created in g#node1"]);
    cli.processLine('create text start-label 155 135 "开始" in node1');

    expect(cli.processLine("tree")).toEqual([
      "svg (800x600)",
      "└── g#flowchart",
      "    └── g#node1",
      "        ├── rect#start  x=120 y=100 w=160 h=60 fill=#4a90d9",
      "        └── text#start-label  (155,135) \"开始\"",
    ]);
  });

  it("uses exact required error messages and leaves state unchanged", () => {
    const cli = new CliApplication();
    expect(cli.processLine("create rect r1 0 0 1 1"))
      .toEqual(["error: no document. use 'init' or 'read' first"]);
    cli.processLine("init");
    cli.processLine("create rect r1 0 0 1 1");
    expect(cli.processLine("create rect r1 1 1 1 1")).toEqual(["error: id already exists: r1"]);
    expect(cli.processLine("scale r1 0")).toEqual(["error: scale factor must be positive"]);
    expect(cli.processLine("set r1 nonsense value")).toEqual(["error: unknown attribute: nonsense"]);
    expect(cli.processLine("tree r1")[0]).toContain("x=0 y=0 w=1 h=1");
    expect(cli.processLine("create box n1 0 0 1 1 title"))
      .toEqual(["error: unknown shape type: box (is the plugin loaded?)"]);
  });

  it("saves valid SVG and locks history at the IO boundary", () => {
    const directory = mkdtempSync(join(tmpdir(), "svg-editor-"));
    temporaryDirectories.push(directory);
    const path = join(directory, "demo.svg");
    const cli = new CliApplication();
    cli.processLine("init 10 20");
    cli.processLine('create text t1 1 2 "A & B"');

    expect(cli.processLine(`save "${path}"`)).toEqual([`saved to ${path} (1 elements)`]);
    expect(cli.processLine("undo")).toEqual(["error: undo not allowed after io command"]);
    expect(readFileSync(path, "utf8")).toContain("A &amp; B");
  });

  it("reads missing ids with warnings", () => {
    const directory = mkdtempSync(join(tmpdir(), "svg-editor-"));
    temporaryDirectories.push(directory);
    const path = join(directory, "input.svg");
    writeFileSync(path, '<svg width="10" height="10"><rect x="0" y="0" width="1" height="1"/></svg>', "utf8");
    const cli = new CliApplication();

    expect(cli.processLine(`read "${path}"`)).toEqual([
      "warning: assigned id rect1 to unnamed <rect>",
      `read ${path} (1 elements)`,
    ]);
  });
});


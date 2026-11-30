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
  it("creates every built-in leaf type and updates type-specific attributes", () => {
    const cli = new CliApplication();
    cli.processLine("init");
    cli.processLine("create rect r 1 2 3 4 blue");
    cli.processLine("create circle c 5 6 7 red");
    cli.processLine("create ellipse e 8 9 10 11 green");
    cli.processLine("create line l 1 2 3 4 black");
    cli.processLine('create text t 12 13 "hello world"');
    cli.processLine("set r width 30");
    cli.processLine("set c r 70");
    cli.processLine("set e ry 110");
    cli.processLine("set l x2 300");
    cli.processLine('set t text "updated text"');

    const tree = cli.processLine("tree").join("\n");
    expect(tree).toContain("rect#r  x=1 y=2 w=30 h=4 fill=blue");
    expect(tree).toContain("circle#c  cx=5 cy=6 r=70 fill=red");
    expect(tree).toContain("ellipse#e  cx=8 cy=9 rx=10 ry=110 fill=green");
    expect(tree).toContain("line#l  (1,2) -> (300,4) stroke=black");
    expect(tree).toContain('text#t  (12,13) "updated text"');
  });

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

    expect(cli.processLine("move c1 30 0")).toEqual(["circle#c1 moved to (130,100)"]);
    expect(cli.processLine("tree c1")[0]).toContain("cx=130");
    expect(cli.processLine("undo")).toEqual(["circle#c1 moved back to (100,100)"]);
    expect(cli.processLine("tree c1")[0]).toContain("cx=100");
    expect(cli.processLine("redo")).toEqual(["circle#c1 moved to (130,100)"]);
    expect(cli.processLine("tree c1")[0]).toContain("cx=130");
    expect(cli.processLine('set title text "My Diagram v2"'))
      .toEqual(['text#title updated: text="My Diagram v2"']);
    expect(cli.processLine("undo")).toEqual(['text#title updated: text="My Diagram"']);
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

  it("keeps both canvas dimensions unchanged when resize validation fails", () => {
    const cli = new CliApplication();
    cli.processLine("init 100 200");
    expect(cli.processLine("canvas 300 -1")).toEqual(["error: canvas dimensions must be positive"]);
    expect(cli.processLine("canvas")).toEqual(["canvas 100x200"]);
  });

  it("supports addto, nested ungroup, front, back and delete with undo", () => {
    const cli = new CliApplication();
    cli.processLine("init");
    cli.processLine("create g outer");
    cli.processLine("create rect a 0 0 1 1 in outer");
    cli.processLine("create rect b 1 1 1 1 in outer");
    cli.processLine("create circle c 2 2 1");
    expect(cli.processLine("addto outer c")).toEqual(["c added to g#outer"]);
    expect(cli.processLine("front a")).toEqual(["rect#a moved to front"]);
    expect(cli.processLine("back c")).toEqual(["circle#c moved to back"]);
    expect(cli.processLine("tree outer").slice(1).map((line) => line.match(/#([^ ]+)/)?.[1]))
      .toEqual(["c", "b", "a"]);

    cli.processLine("group inner b a");
    expect(cli.processLine("ungroup inner")).toEqual(["g#inner ungrouped (2 children promoted)"]);
    expect(cli.processLine("delete outer")).toEqual(["g#outer deleted"]);
    expect(cli.processLine("tree")).toEqual(["svg (800x600)"]);
    expect(cli.processLine("undo")).toEqual(["g#outer restored into svg"]);
    expect(cli.processLine("tree outer").length).toBe(4);
  });

  it("scales containers recursively and supports common group attributes", () => {
    const cli = new CliApplication();
    cli.processLine("init");
    cli.processLine("create g node");
    cli.processLine("create rect r1 10 20 30 40 in node");
    cli.processLine("set node fill red");
    cli.processLine("scale node 2");
    expect(cli.processLine("tree")).toEqual([
      "svg (800x600)",
      "└── g#node fill=red",
      "    └── rect#r1  x=20 y=40 w=60 h=80",
    ]);
  });

  it("renders show details including parent and styles", () => {
    const cli = new CliApplication();
    cli.processLine("init");
    cli.processLine("create g markers");
    cli.processLine("create circle c1 100 100 20 red in markers");
    expect(cli.processLine("show c1")).toEqual([
      "circle#c1  parent=g#markers",
      "  cx=100 cy=100 r=20",
      "  fill=red",
    ]);
  });

  it("reports create-in and file errors with the specified forms", () => {
    const cli = new CliApplication();
    cli.processLine("init");
    cli.processLine("create rect r1 0 0 1 1");
    expect(cli.processLine("create circle c1 0 0 1 in missing"))
      .toEqual(["error: no such container: missing"]);
    expect(cli.processLine("create circle c1 0 0 1 in r1"))
      .toEqual(["error: not a container: r1"]);
    expect(cli.processLine("read definitely-missing.svg"))
      .toEqual(["error: cannot read file: definitely-missing.svg"]);
  });

  it("rejects grouping an ancestor with its descendant without mutation", () => {
    const cli = new CliApplication();
    cli.processLine("init");
    cli.processLine("create g markers");
    cli.processLine("create circle c1 1 1 1 in markers");
    expect(cli.processLine("group bad c1 markers"))
      .toEqual(["error: cannot group a container into its own descendant: markers"]);
    expect(cli.processLine("tree")).toEqual([
      "svg (800x600)",
      "└── g#markers",
      "    └── circle#c1  cx=1 cy=1 r=1",
    ]);
  });
});


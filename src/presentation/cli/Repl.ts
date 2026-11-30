import { createInterface } from "node:readline";
import type { CliApplication } from "./CliApplication.js";

export class Repl {
  public constructor(private readonly application: CliApplication) {}

  public async run(): Promise<void> {
    process.stdout.write("svg-editor 0.1 — type 'help' for commands\n\n");
    const interface_ = createInterface({ input: process.stdin, output: process.stdout, prompt: "svg> " });
    interface_.prompt();
    for await (const line of interface_) {
      for (const output of this.application.processLine(line)) process.stdout.write(`${output}\n`);
      interface_.prompt();
    }
  }
}


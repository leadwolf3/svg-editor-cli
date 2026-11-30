import { CliApplication } from "./presentation/cli/CliApplication.js";
import { Repl } from "./presentation/cli/Repl.js";

await new Repl(new CliApplication()).run();


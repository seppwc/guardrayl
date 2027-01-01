import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import {
  EXIT_SUCCESS,
  type CliCommand,
  type CommandContext,
} from "../../command-line/cli-command";
import type { CommandArguments } from "../../command-line/command-arguments";
import { RpcClientGenerator } from "./rpc-client-generator";

const USAGE =
  'rpc-types (--url <openapi-url> [--header "<name>: <value>"] | --file <openapi.json>) --out <file>';

export class RpcTypesCommand implements CliCommand {
  readonly names = ["rpc-types"];
  readonly usage = [USAGE];
  readonly options = ["--url", "--file", "--out", "--header"];

  async run(
    args: CommandArguments,
    { projectRoot, stdout }: CommandContext,
  ): Promise<number> {
    const url = args.url("--url");
    const file = args.path("--file");
    const outFile = args.path("--out");
    const hasOneSource = (url === undefined) !== (file === undefined);
    if (!hasOneSource || outFile === undefined) {
      throw new Error(`Usage: guardrayl ${USAGE}`);
    }

    const generator = new RpcClientGenerator(
      file === undefined
        ? { url: url!, headers: args.headers("--header") }
        : { file: resolve(projectRoot, file) },
    );
    const { source, operationCount } = await generator.generate();
    const outPath = resolve(projectRoot, outFile);
    this.writeFile(outPath, source);
    stdout.write(
      `Wrote a client for ${operationCount} operation(s) -> ${relative(projectRoot, outPath)}\n`,
    );
    return EXIT_SUCCESS;
  }

  private writeFile(path: string, content: string): void {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content, "utf8");
  }
}

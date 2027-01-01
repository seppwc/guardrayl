import { renderRpcTypes } from "./rpc-types-renderer";
import { readOperations, requestOperations } from "./openapi-request";

interface RunningApp {
  /** The OpenAPI document of a running app, such as `http://127.0.0.1:3000/openapi.json`. */
  readonly url: string;
  /** Sent with the request, for a document that is not public. */
  readonly headers?: Readonly<Record<string, string>>;
}

interface PrintedDocument {
  /** The path of a file with what `guardrayl openapi` prints. */
  readonly file: string;
}

export type RpcClientGeneratorOptions = RunningApp | PrintedDocument;

export interface GeneratedRpcClient {
  /** A TypeScript module that exports `Api` and `createClient()`. */
  readonly source: string;
  readonly operationCount: number;
}

/** Generates a typed client from the OpenAPI document of an app. */
export class RpcClientGenerator {
  constructor(private readonly options: RpcClientGeneratorOptions) {}

  async generate(): Promise<GeneratedRpcClient> {
    const { options } = this;
    const operations =
      "file" in options
        ? await readOperations(options.file)
        : await requestOperations(options.url, options.headers ?? {});
    return {
      source: renderRpcTypes(operations),
      operationCount: operations.length,
    };
  }
}

/** The few parts of Node the examples use, so that checking them needs no extra package. */
declare const process: { argv: string[]; env: Record<string, string | undefined> };

declare module "node:fs/promises" {
  export function writeFile(path: string, content: string, encoding: "base64"): Promise<void>;
}

declare module "node:http" {
  interface IncomingRequest extends AsyncIterable<Uint8Array> {
    headers: Record<string, string | string[] | undefined>;
  }
  interface OutgoingResponse {
    writeHead(status: number): OutgoingResponse;
    end(): void;
  }
  export function createServer(handle: (request: IncomingRequest, response: OutgoingResponse) => void): { listen(port: number, host: string): void };
}

declare module "node:stream/consumers" {
  export function buffer(stream: AsyncIterable<Uint8Array>): Promise<Uint8Array>;
}

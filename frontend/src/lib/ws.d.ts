declare module "next/dist/compiled/ws" {
  export default class Socket {
    constructor(
      url: string,
      options: { headers: Record<string, string>; handshakeTimeout: number },
    );
    send(data: string | Buffer): void;
    on(event: "message", callback: (data: Buffer) => void): void;
    on(event: "error" | "close", callback: () => void): void;
    terminate(): void;
    close(): void;
  }
}

type Listener = (event: never) => void;

/** A WebSocket whose other side is played by the test. */
export class FakeWebSocket {
  /** Every socket that was opened, newest last. */
  static opened: FakeWebSocket[] = [];
  readonly sent: string[] = [];
  readonly url: string;
  isClosedByClient = false;
  private readonly listeners = new Map<string, Listener>();

  constructor(url: string) {
    this.url = url;
    FakeWebSocket.opened.push(this);
  }

  static get newest(): FakeWebSocket {
    return FakeWebSocket.opened.at(-1)!;
  }

  addEventListener(type: string, listener: Listener): void {
    this.listeners.set(type, listener);
  }

  send(text: string): void {
    this.sent.push(text);
  }

  close(): void {
    this.isClosedByClient = true;
  }

  /** Opens the connection, and answers the hello. */
  async accept(): Promise<void> {
    this.emit("open", {});
    await Promise.resolve();
    this.receive({ type: "ready" });
  }

  receive(message: unknown): void {
    this.receiveText(JSON.stringify(message));
  }

  receiveText(data: string): void {
    this.emit("message", { data });
  }

  /** `1006` is what a client sees when a connection breaks. */
  lose(code = 1006): void {
    this.emit("close", { code });
  }

  private emit(type: string, event: object): void {
    this.listeners.get(type)?.(event as never);
  }
}

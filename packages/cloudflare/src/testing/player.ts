import type { Miniflare } from "miniflare";

type Message = Readonly<Record<string, unknown>>;
type PlayerSocket = NonNullable<Awaited<ReturnType<Miniflare["dispatchFetch"]>>["webSocket"]>;

const TIMEOUT_MS = 5_000;

/** A client that keeps what it receives, so that a test can wait for it. */
export class Player {
  readonly messages: Message[] = [];
  closeCode?: number;
  private readonly socket: PlayerSocket;

  private constructor(socket: PlayerSocket) {
    this.socket = socket;
    socket.addEventListener("message", ({ data }) => {
      this.messages.push(data === "pong" ? { type: "pong" } : JSON.parse(String(data)));
    });
    socket.addEventListener("close", ({ code }) => (this.closeCode = code));
    socket.accept();
  }

  static async connect(
    worker: Miniflare,
    roomId: string,
    headers: Record<string, string> = {},
  ): Promise<Player> {
    const response = await worker.dispatchFetch(`http://game.example/rooms/${roomId}`, {
      headers: { upgrade: "websocket", ...headers },
    });
    if (!response.webSocket) throw new Error(`Got status ${response.status}`);
    return new Player(response.webSocket);
  }

  /** Connects, says hello, and watches the game. */
  static async join(worker: Miniflare, roomId: string, name: string): Promise<Player> {
    const player = await Player.connect(worker, roomId);
    player.send({ type: "hello", authorization: `Bearer ${name}` });
    player.send({ type: "watch", id: "view", name: "game.view", input: { roomId } });
    await player.waitFor((message) => message.type === "update");
    return player;
  }

  send(message: unknown): void {
    this.sendText(JSON.stringify(message));
  }

  sendText(text: string): void {
    this.socket.send(text);
  }

  async call(name: string, roomId: string): Promise<unknown> {
    const id = `call-${this.messages.length}-${name}`;
    this.send({ type: "call", id, name, input: { roomId } });
    return (await this.waitFor((message) => message.id === id)).outcome;
  }

  /** The data of the newest update. */
  get view(): Message | undefined {
    const update = this.messages.filter(({ type }) => type === "update").at(-1);
    return (update?.outcome as { data?: Message } | undefined)?.data;
  }

  waitFor(matches: (message: Message) => boolean): Promise<Message> {
    return this.waitUntil(() => this.messages.find(matches));
  }

  waitForView(matches: (view: Message) => boolean): Promise<Message> {
    return this.waitUntil(() => (this.view && matches(this.view) ? this.view : undefined));
  }

  waitForClose(): Promise<number> {
    return this.waitUntil(() => this.closeCode);
  }

  close(): void {
    this.socket.close(1000);
  }

  private async waitUntil<T>(find: () => T | undefined): Promise<T> {
    const end = Date.now() + TIMEOUT_MS;
    for (;;) {
      const found = find();
      if (found !== undefined) return found;
      if (Date.now() > end) throw new Error(`Timed out. Received ${JSON.stringify(this.messages)}`);
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }
}

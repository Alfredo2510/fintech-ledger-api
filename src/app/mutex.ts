/**
 * Serializes async critical sections. The in-memory store needs it because a
 * balance check and the balance update must not interleave with another write.
 * With Postgres you would get the same guarantee from SELECT ... FOR UPDATE
 * on the affected account rows inside one transaction.
 */
export class Mutex {
  private tail: Promise<void> = Promise.resolve();

  async run<T>(task: () => Promise<T>): Promise<T> {
    const previous = this.tail;
    let release!: () => void;
    this.tail = new Promise<void>((resolve) => {
      release = resolve;
    });
    await previous;
    try {
      return await task();
    } finally {
      release();
    }
  }
}

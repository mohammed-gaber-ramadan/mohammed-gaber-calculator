// A Web Storage stand-in for data-layer tests, which can be told to fail like a full or blocked store.
export class MemoryStorage implements Storage {
  private readonly items = new Map<string, string>();
  /** When true, setItem throws, as a full store does (QuotaExceededError). */
  failWrites = false;
  /** When true, removeItem throws. */
  failRemoves = false;
  writes = 0;

  get length(): number {
    return this.items.size;
  }

  clear(): void {
    this.items.clear();
  }

  getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.items.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    if (this.failRemoves) throw new DOMException('Removal refused.', 'InvalidStateError');
    this.writes += 1;
    this.items.delete(key);
  }

  setItem(key: string, value: string): void {
    if (this.failWrites) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    this.writes += 1;
    this.items.set(key, value);
  }

  keys(): string[] {
    return [...this.items.keys()];
  }
}

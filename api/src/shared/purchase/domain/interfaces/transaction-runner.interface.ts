/** Opaque transaction runner interface owned by Domain (03_ARCHITECTURE.md Decision 5.7.3). */
export interface ITransactionRunner {
  run<T>(fn: (tx: unknown) => Promise<T>): Promise<T>;
}

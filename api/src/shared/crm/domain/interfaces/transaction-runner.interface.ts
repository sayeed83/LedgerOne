export interface ITransactionRunner {
  run<T>(fn: (tx: unknown) => Promise<T>): Promise<T>;
}

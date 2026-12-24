export enum SerialNumberStatus {
  InStock = "IN_STOCK",
  Sold = "SOLD",
  Returned = "RETURNED",
  Disposed = "DISPOSED",
}

export enum StockValuationMethod {
  Fifo = "FIFO",
  WeightedAverage = "WEIGHTED_AVERAGE",
}

export class InventoryExtError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) {
    super(message);
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

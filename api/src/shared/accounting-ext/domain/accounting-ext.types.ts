export enum VoucherStatus {
  Draft = "DRAFT",
  Posted = "POSTED",
  Cancelled = "CANCELLED",
}

export enum FinancialClosingStatus {
  Open = "OPEN",
  InProgress = "IN_PROGRESS",
  Closed = "CLOSED",
}

export class AccountingExtError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) {
    super(message);
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

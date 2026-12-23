/** Optional allocation of a Customer-sourced Receipt against a Sales Invoice (RCP-002, ADR-025). */
export class ReceiptAllocation {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly receiptId: bigint,
    public readonly invoiceUuid: string,
    public readonly allocatedAmount: string,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateReceiptAllocationProps {
  invoiceUuid: string;
  allocatedAmount: string;
  createdBy?: bigint | null;
}

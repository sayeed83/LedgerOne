/** Optional allocation of a Vendor-directed Payment against a Purchase Invoice (PAY-002, ADR-026). */
export class PaymentAllocation {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly paymentId: bigint,
    public readonly purchaseInvoiceUuid: string,
    public readonly allocatedAmount: string,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreatePaymentAllocationProps {
  purchaseInvoiceUuid: string;
  allocatedAmount: string;
  createdBy?: bigint | null;
}

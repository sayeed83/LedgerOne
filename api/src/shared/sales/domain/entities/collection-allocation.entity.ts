/** Domain entity for a Collection-to-Invoice allocation (00_BUSINESS_RULES.md Ch.53, COL-001/COL-002, ADR-016). */
export class CollectionAllocation {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly collectionId: bigint,
    public readonly invoiceId: bigint,
    public readonly allocatedAmount: string,
    public readonly allocatedAt: Date,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateCollectionAllocationProps {
  invoiceId: bigint;
  allocatedAmount: string;
  allocatedAt: Date;
  createdBy?: bigint | null;
}

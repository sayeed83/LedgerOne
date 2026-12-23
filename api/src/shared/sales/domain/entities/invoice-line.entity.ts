/** Domain entity for a Sales Invoice Line (00_BUSINESS_RULES.md Ch.50.3, INV-001, ADR-013). */
export class InvoiceLine {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly invoiceId: bigint,
    public readonly salesOrderLineId: bigint,
    public readonly productUuid: string,
    public readonly quantity: string,
    public readonly unitPrice: string,
    public readonly lineSubtotal: string,
    public readonly taxRate: string,
    public readonly taxAmount: string,
    public readonly lineTotal: string,
    public readonly description: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateInvoiceLineProps {
  salesOrderLineId: bigint;
  productUuid: string;
  quantity: string;
  unitPrice: string;
  lineSubtotal: string;
  taxRate: string;
  taxAmount: string;
  lineTotal: string;
  description?: string | null;
  createdBy?: bigint | null;
}

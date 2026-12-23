/** Domain entity for a Debit Note Line (00_BUSINESS_RULES.md Ch.59.3, DBN-001/DBN-003, ADR-022). */
export class DebitNoteLine {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly debitNoteId: bigint,
    public readonly purchaseInvoiceLineId: bigint | null,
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

export interface CreateDebitNoteLineProps {
  purchaseInvoiceLineId?: bigint | null;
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

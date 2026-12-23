/** Domain entity for a Credit Note Line (00_BUSINESS_RULES.md Ch.51.3, CRN-001/CRN-003, ADR-014). */
export class CreditNoteLine {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly creditNoteId: bigint,
    public readonly invoiceLineId: bigint | null,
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

export interface CreateCreditNoteLineProps {
  invoiceLineId?: bigint | null;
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

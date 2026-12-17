// Domain entity for a Price List Line (00_BUSINESS_RULES.md Ch.46.3) — one
// Product's unit price on a Price List, from a minimum quantity, over an
// effective date range. Each line is one quantity-break tier (PRC-001/
// PRC-003); there is no separate tier or version entity (ADR-004).
// Tenant-owned (06_DATABASE_STANDARDS.md MT-001). `priceListId` is a real,
// in-module foreign key (sales.prisma FK-001) — a plain bigint, mirroring
// Tax Rule's own `taxGroupId`; `productUuid` is a cross-module reference
// (FK-002) to Inventory's `products.uuid`. Data shape only — PRC-001's
// overlap rule, PRC-002/PRC-003's price resolution and base-Unit
// requirement, PRC-004's Company check, PRC-007's no-backdating and
// immutability rules, and Ch.46.8's value validations are all
// Business-layer concerns for a later milestone, not implemented here.
//
// `price` (DECIMAL(20,4)) and `minimumQuantity` (DECIMAL(18,6)) are mapped
// to plain fixed-point strings, mirroring Customer's own `creditLimit`
// mapping — a cross-module Domain import of a shared `DecimalValue` type is
// architecturally forbidden at this layer (see unit.entity.ts's own header
// comment, inventory module).
export class PriceListLine {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly priceListId: bigint,
    public readonly productUuid: string,
    public readonly price: string,
    public readonly minimumQuantity: string,
    public readonly effectiveStartDate: Date,
    public readonly effectiveEndDate: Date | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

/** Fields required to persist a new Price List Line row; identity/timestamps are assigned by the database, and the parent Price List is supplied separately. */
export interface CreatePriceListLineProps {
  productUuid: string;
  price: string;
  minimumQuantity: string;
  effectiveStartDate: Date;
  effectiveEndDate?: Date | null;
  createdBy?: bigint | null;
}

/** Fields a caller may revise on an existing Price List Line row. Which fields may change for a future-dated vs. effective line (PRC-007) is a Business-layer concern. */
export interface UpdatePriceListLineProps {
  productUuid?: string;
  price?: string;
  minimumQuantity?: string;
  effectiveStartDate?: Date;
  effectiveEndDate?: Date | null;
  updatedBy?: bigint | null;
}

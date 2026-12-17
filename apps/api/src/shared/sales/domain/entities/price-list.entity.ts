// Domain entity for a Price List (00_BUSINESS_RULES.md Ch.46) — a Company's
// long-lived default selling-price record, whose applicable "version" on any
// date is the set of its Price List Lines effective on that date (Ch.46.5,
// ADR-004). Tenant-owned (06_DATABASE_STANDARDS.md MT-001), carrying
// `companyUuid` and `currencyUuid` directly (cross-module references,
// FK-002, no DB-level FK), mirroring Customer's own ownership shape. Data
// shape only — no lifecycle status (Ch.46.5 defines no Price List state
// machine) and no transition methods; name-uniqueness within the Company
// (Ch.46.8) and PRC-006's Currency lock once a line exists are
// Business-layer concerns for a later milestone, not implemented here.
export class PriceList {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly name: string,
    public readonly currencyUuid: string,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

/** Fields required to persist a new Price List row; identity/timestamps are assigned by the database. */
export interface CreatePriceListProps {
  companyUuid: string;
  name: string;
  currencyUuid: string;
  createdBy?: bigint | null;
}

/** Fields a caller may revise on an existing Price List row. */
export interface UpdatePriceListProps {
  name?: string;
  currencyUuid?: string;
  updatedBy?: bigint | null;
}

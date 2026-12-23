/** Mirrors 00_BUSINESS_RULES.md Ch.51.5 Credit Note lifecycle and `sales.prisma` `CreditNoteStatus` (ADR-014). */
export enum CreditNoteStatus {
  Draft = "DRAFT",
  Posted = "POSTED",
  Applied = "APPLIED",
}

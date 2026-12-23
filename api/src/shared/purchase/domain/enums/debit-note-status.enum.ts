/** Debit Note lifecycle statuses (00_BUSINESS_RULES.md Ch.59.5, ADR-022). */
export enum DebitNoteStatus {
  Draft = "DRAFT",
  Posted = "POSTED",
  Applied = "APPLIED",
}

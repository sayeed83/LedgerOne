/** Lead qualification lifecycle (00_BUSINESS_RULES.md Ch.71.5, LED-002, LED-003, ADR-032). */
export enum LeadStatus {
  New = "NEW",
  Contacted = "CONTACTED",
  Qualified = "QUALIFIED",
  Disqualified = "DISQUALIFIED",
  Converted = "CONVERTED",
}

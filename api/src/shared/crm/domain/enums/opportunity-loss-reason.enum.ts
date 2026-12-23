/** Mandatory loss reason codes when closing an Opportunity as Lost (Ch.72, OPP-003, ADR-033). */
export enum OpportunityLossReason {
  Price = "PRICE",
  Competitor = "COMPETITOR",
  Timing = "TIMING",
  NoBudget = "NO_BUDGET",
  NoDecision = "NO_DECISION",
  RequirementsMismatch = "REQUIREMENTS_MISMATCH",
  Other = "OTHER",
}

/** Qualified sales pipeline stages (00_BUSINESS_RULES.md Ch.72.5, OPP-002, ADR-033). */
export enum OpportunityStage {
  Qualification = "QUALIFICATION",
  NeedsAnalysis = "NEEDS_ANALYSIS",
  Proposal = "PROPOSAL",
  Negotiation = "NEGOTIATION",
  Won = "WON",
  Lost = "LOST",
}

/** Default forecast probability weighting (%) by stage (OPP-002, Example 72.11). */
export const OPPORTUNITY_STAGE_PROBABILITY: Readonly<Record<OpportunityStage, string>> = {
  [OpportunityStage.Qualification]: "10.00",
  [OpportunityStage.NeedsAnalysis]: "25.00",
  [OpportunityStage.Proposal]: "50.00",
  [OpportunityStage.Negotiation]: "70.00",
  [OpportunityStage.Won]: "100.00",
  [OpportunityStage.Lost]: "0.00",
};

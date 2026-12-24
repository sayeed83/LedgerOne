/** Payroll Run lifecycle (00_BUSINESS_RULES.md Ch.78.5, PAY-101–PAY-104, ADR-039). */
export enum PayrollRunStatus {
  Initiated = "INITIATED",
  Calculated = "CALCULATED",
  Reviewed = "REVIEWED",
  Approved = "APPROVED",
  Posted = "POSTED",
  Disbursed = "DISBURSED",
}

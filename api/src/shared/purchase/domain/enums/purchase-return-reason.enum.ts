/** Purchase Return reason codes (00_BUSINESS_RULES.md Ch.60.3, §60.12, ADR-023). */
export enum PurchaseReturnReason {
  Defect = "DEFECT",
  OverShipment = "OVER_SHIPMENT",
  QualityFailure = "QUALITY_FAILURE",
}

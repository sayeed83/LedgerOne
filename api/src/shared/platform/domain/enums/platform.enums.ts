export enum ImportTargetType {
  Product = "PRODUCT",
  Customer = "CUSTOMER",
  Vendor = "VENDOR",
  OpeningBalance = "OPENING_BALANCE",
}

export enum ImportJobStatus {
  Uploaded = "UPLOADED",
  Validated = "VALIDATED",
  Processing = "PROCESSING",
  Completed = "COMPLETED",
  Failed = "FAILED",
}

export enum ExportTargetType {
  FinancialOverview = "FINANCIAL_OVERVIEW",
  OperationalReport = "OPERATIONAL_REPORT",
  Customers = "CUSTOMERS",
  Vendors = "VENDORS",
  Invoices = "INVOICES",
  Employees = "EMPLOYEES",
  GstSummary = "GST_SUMMARY",
}

export enum ExportFormat {
  Csv = "CSV",
  Json = "JSON",
  Pdf = "PDF",
}

export enum ApiIntegrationStatus {
  Requested = "REQUESTED",
  Authorized = "AUTHORIZED",
  Active = "ACTIVE",
  Revoked = "REVOKED",
}

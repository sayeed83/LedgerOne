import type { ApiError } from "@/services/api-client";

const REPORTING_ERROR_MESSAGES: Record<string, string> = {
  ACC_FISCAL_PERIOD_NOT_FOUND: "This Fiscal Period could not be found. It may have been removed.",
  ACC_FINANCIAL_YEAR_NOT_FOUND: "This Financial Year could not be found. It may have been removed.",
  ACC_REPORT_SCOPE_REQUIRED: "Select a Fiscal Period, a Financial Year, or a date range before running this report.",
  ACC_INVALID_REPORT_DATE_RANGE: "The date range is invalid — the end date must be on or after the start date.",
  ACC_INVALID_REPORT_CURSOR: "This report page reference is no longer valid — reload and try again.",
  ACC_DOMAIN_ERROR: "Please check the highlighted fields and try again.",
  VALIDATION_ERROR: "Please check the highlighted fields and try again.",
  NETWORK_ERROR: "Unable to reach the server. Check your connection and try again.",
  REPORTING_PERMISSION_DENIED: "You do not have permission to perform this reporting action.",
  REPORTING_DASHBOARD_NOT_FOUND: "Dashboard configuration was not found.",
  REPORTING_DASHBOARD_NAME_EXISTS: "A dashboard with this name already exists for the company.",
  REPORTING_KPI_NOT_FOUND: "KPI definition was not found.",
  REPORTING_KPI_CODE_EXISTS: "A KPI with this code already exists for the company.",
  REPORTING_VALIDATION_ERROR: "Please review the reporting configuration fields and try again.",
};

export function getReportingErrorMessage(error: ApiError | null | undefined): string | undefined {
  if (!error) {
    return undefined;
  }
  return REPORTING_ERROR_MESSAGES[error.code] ?? error.message ?? "Something went wrong. Please try again.";
}

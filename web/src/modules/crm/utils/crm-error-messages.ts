import type { ApiError } from "@/services/api-client";

const CRM_ERROR_MESSAGES: Record<string, string> = {
  AUTHZ_PERMISSION_DENIED: "You do not have permission to perform this CRM action.",
  CRM_LEAD_NOT_FOUND: "The requested Lead could not be found.",
  CRM_INVALID_LEAD_STATUS_TRANSITION: "That status transition is not permitted for the Lead's current status.",
  CRM_LEAD_IMMUTABLE: "Converted Leads are terminal and cannot be modified.",
  CRM_LEAD_VALIDATION_ERROR: "Please provide a name, source, and at least one contact method (email or phone).",
  CRM_OPPORTUNITY_NOT_FOUND: "The requested Opportunity could not be found.",
  CRM_INVALID_OPPORTUNITY_STAGE_TRANSITION: "That stage transition is not allowed for a closed Opportunity.",
  CRM_OPPORTUNITY_IMMUTABLE: "Closed Opportunities (Won/Lost) cannot be modified.",
  CRM_OPPORTUNITY_VALIDATION_ERROR: "Please provide a positive estimated value, valid close date, and required loss reason.",
  CRM_ACTIVITY_NOT_FOUND: "The requested Activity could not be found.",
  CRM_INVALID_ACTIVITY_STATUS_TRANSITION: "That transition is only allowed for Scheduled Activities.",
  CRM_ACTIVITY_IMMUTABLE: "Completed or Cancelled Activities cannot be modified.",
  CRM_ACTIVITY_VALIDATION_ERROR: "Every Activity requires a subject, assigned user, and exactly one parent (Lead, Opportunity, or CRM Customer).",
  CRM_CUSTOMER_NOT_FOUND: "The requested CRM Customer could not be found.",
  CRM_CUSTOMER_VALIDATION_ERROR: "Display name and assigned relationship owner are required.",
  VALIDATION_ERROR: "Please check the highlighted fields and try again.",
};

export function getCrmErrorMessage(error: ApiError | null | undefined): string | undefined {
  if (!error) return undefined;
  return CRM_ERROR_MESSAGES[error.code] ?? error.message ?? "An unexpected CRM error occurred.";
}

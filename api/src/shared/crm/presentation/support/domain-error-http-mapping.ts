import {
  ActivityImmutableError,
  ActivityNotFoundError,
  ActivityValidationError,
  CrmCustomerNotFoundError,
  CrmCustomerValidationError,
  DomainError,
  InvalidActivityStatusTransitionError,
  InvalidLeadStatusTransitionError,
  InvalidOpportunityStageTransitionError,
  LeadImmutableError,
  LeadNotFoundError,
  LeadValidationError,
  OpportunityImmutableError,
  OpportunityNotFoundError,
  OpportunityValidationError,
  PermissionDeniedError,
} from "../../business/crm-errors";

export interface HttpErrorMapping {
  status: number;
  code: string;
}

export function mapDomainErrorToHttp(error: DomainError): HttpErrorMapping {
  if (error instanceof PermissionDeniedError) {
    return { status: 403, code: "AUTHZ_PERMISSION_DENIED" };
  }
  if (error instanceof LeadNotFoundError) {
    return { status: 404, code: "CRM_LEAD_NOT_FOUND" };
  }
  if (error instanceof InvalidLeadStatusTransitionError) {
    return { status: 409, code: "CRM_INVALID_LEAD_STATUS_TRANSITION" };
  }
  if (error instanceof LeadImmutableError) {
    return { status: 409, code: "CRM_LEAD_IMMUTABLE" };
  }
  if (error instanceof LeadValidationError) {
    return { status: 422, code: "CRM_LEAD_VALIDATION_ERROR" };
  }
  if (error instanceof OpportunityNotFoundError) {
    return { status: 404, code: "CRM_OPPORTUNITY_NOT_FOUND" };
  }
  if (error instanceof InvalidOpportunityStageTransitionError) {
    return { status: 409, code: "CRM_INVALID_OPPORTUNITY_STAGE_TRANSITION" };
  }
  if (error instanceof OpportunityImmutableError) {
    return { status: 409, code: "CRM_OPPORTUNITY_IMMUTABLE" };
  }
  if (error instanceof OpportunityValidationError) {
    return { status: 422, code: "CRM_OPPORTUNITY_VALIDATION_ERROR" };
  }
  if (error instanceof ActivityNotFoundError) {
    return { status: 404, code: "CRM_ACTIVITY_NOT_FOUND" };
  }
  if (error instanceof InvalidActivityStatusTransitionError) {
    return { status: 409, code: "CRM_INVALID_ACTIVITY_STATUS_TRANSITION" };
  }
  if (error instanceof ActivityImmutableError) {
    return { status: 409, code: "CRM_ACTIVITY_IMMUTABLE" };
  }
  if (error instanceof ActivityValidationError) {
    return { status: 422, code: "CRM_ACTIVITY_VALIDATION_ERROR" };
  }
  if (error instanceof CrmCustomerNotFoundError) {
    return { status: 404, code: "CRM_CUSTOMER_NOT_FOUND" };
  }
  if (error instanceof CrmCustomerValidationError) {
    return { status: 422, code: "CRM_CUSTOMER_VALIDATION_ERROR" };
  }
  return { status: 422, code: "CRM_DOMAIN_ERROR" };
}

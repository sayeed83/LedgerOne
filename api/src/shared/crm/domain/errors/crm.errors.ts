import { ActivityStatus } from "../enums/activity-status.enum";
import { LeadStatus } from "../enums/lead-status.enum";
import { OpportunityStage } from "../enums/opportunity-stage.enum";

export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class PermissionDeniedError extends DomainError {
  constructor(userUuid: string, permissionKey: string) {
    super(`User '${userUuid}' lacks required permission '${permissionKey}'.`);
  }
}

export class LeadNotFoundError extends DomainError {
  constructor(leadUuid: string) {
    super(`Lead '${leadUuid}' was not found.`);
  }
}

export class LeadValidationError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class InvalidLeadStatusTransitionError extends DomainError {
  constructor(from: LeadStatus, to: LeadStatus) {
    super(`Cannot transition Lead from status '${from}' to '${to}'.`);
  }
}

export class LeadImmutableError extends DomainError {
  constructor(leadUuid: string, status: LeadStatus) {
    super(`Lead '${leadUuid}' is in terminal status '${status}' and cannot be modified.`);
  }
}

export class OpportunityNotFoundError extends DomainError {
  constructor(opportunityUuid: string) {
    super(`Opportunity '${opportunityUuid}' was not found.`);
  }
}

export class OpportunityValidationError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class InvalidOpportunityStageTransitionError extends DomainError {
  constructor(from: OpportunityStage, to: OpportunityStage) {
    super(`Cannot transition Opportunity from stage '${from}' to '${to}'.`);
  }
}

export class OpportunityImmutableError extends DomainError {
  constructor(opportunityUuid: string, stage: OpportunityStage) {
    super(`Opportunity '${opportunityUuid}' is closed in stage '${stage}' and cannot be modified.`);
  }
}

export class ActivityNotFoundError extends DomainError {
  constructor(activityUuid: string) {
    super(`Activity '${activityUuid}' was not found.`);
  }
}

export class ActivityValidationError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class InvalidActivityStatusTransitionError extends DomainError {
  constructor(from: ActivityStatus, to: ActivityStatus) {
    super(`Cannot transition Activity from status '${from}' to '${to}'.`);
  }
}

export class ActivityImmutableError extends DomainError {
  constructor(activityUuid: string, status: ActivityStatus) {
    super(`Activity '${activityUuid}' is in terminal status '${status}' and cannot be modified.`);
  }
}

export class CrmCustomerNotFoundError extends DomainError {
  constructor(crmCustomerUuid: string) {
    super(`CRM Customer '${crmCustomerUuid}' was not found.`);
  }
}

export class CrmCustomerValidationError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

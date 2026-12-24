import { ApprovalRequestStatus, BusinessLocationType } from "../enums/governance.enums";

export class GovernanceError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) {
    super(message);
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export interface TimeZoneSettingView {
  uuid: string;
  companyUuid: string | null;
  branchUuid: string | null;
  ianaZone: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessLocationView {
  uuid: string;
  companyUuid: string;
  branchUuid: string | null;
  name: string;
  locationType: BusinessLocationType;
  addressLine1: string;
  addressLine2: string | null;
  city: string | null;
  region: string | null;
  postalCode: string | null;
  countryCode: string;
  defaultTaxGroupUuid: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface ApprovalWorkflowView {
  uuid: string;
  companyUuid: string;
  entityType: string;
  name: string;
  thresholdAmount: string;
  approverRole: string;
  isActive: boolean;
}

export interface ApprovalRequestView {
  uuid: string;
  companyUuid: string;
  workflowUuid: string;
  entityType: string;
  entityUuid: string;
  amount: string;
  status: ApprovalRequestStatus;
  submitterUserUuid: string;
  approverUserUuid: string | null;
  decisionNotes: string | null;
  decidedAt: string | null;
  createdAt: string;
}

export interface DelegationView {
  uuid: string;
  companyUuid: string;
  delegatorUserUuid: string;
  delegateUserUuid: string;
  scope: string;
  startDate: string;
  endDate: string;
  reason: string | null;
  isActive: boolean;
}

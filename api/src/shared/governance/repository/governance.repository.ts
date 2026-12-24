import { randomUUID } from "crypto";
import { prisma } from "../../../database/client";
import {
  ApprovalRequestStatus,
  BusinessLocationType,
} from "../domain/enums/governance.enums";
import { GovernanceError } from "../domain/entities/governance.types";

export class GovernanceRepository {
  async listTimeZones(tenantId: bigint, companyUuid?: string) {
    return prisma.timeZoneSetting.findMany({
      where: { tenantId, ...(companyUuid ? { companyUuid } : {}) },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });
  }

  async createTimeZone(
    tenantId: bigint,
    data: { companyUuid?: string | null; branchUuid?: string | null; ianaZone: string; isDefault: boolean },
  ) {
    return prisma.timeZoneSetting.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: data.companyUuid ?? null,
        branchUuid: data.branchUuid ?? null,
        ianaZone: data.ianaZone,
        isDefault: data.isDefault,
      },
    });
  }

  async listLocations(tenantId: bigint, companyUuid: string) {
    return prisma.businessLocation.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      orderBy: [{ locationType: "asc" }, { name: "asc" }],
    });
  }

  async createLocation(
    tenantId: bigint,
    data: {
      companyUuid: string;
      branchUuid?: string | null;
      name: string;
      locationType: BusinessLocationType;
      addressLine1: string;
      addressLine2?: string | null;
      city?: string | null;
      region?: string | null;
      postalCode?: string | null;
      countryCode: string;
      defaultTaxGroupUuid?: string | null;
    },
  ) {
    return prisma.businessLocation.create({
      data: { uuid: randomUUID(), tenantId, ...data },
    });
  }

  async listWorkflows(tenantId: bigint, companyUuid: string) {
    return prisma.approvalWorkflow.findMany({
      where: { tenantId, companyUuid },
      orderBy: [{ entityType: "asc" }, { thresholdAmount: "asc" }],
    });
  }

  async createWorkflow(
    tenantId: bigint,
    data: { companyUuid: string; entityType: string; name: string; thresholdAmount: string; approverRole: string },
  ) {
    return prisma.approvalWorkflow.create({
      data: { uuid: randomUUID(), tenantId, ...data },
    });
  }

  async listRequests(tenantId: bigint, companyUuid: string) {
    return prisma.approvalRequest.findMany({
      where: { tenantId, companyUuid },
      include: { workflow: { select: { uuid: true } } },
      orderBy: [{ createdAt: "desc" }],
    });
  }

  async createRequest(
    tenantId: bigint,
    data: { companyUuid: string; workflowUuid: string; entityType: string; entityUuid: string; amount: string; submitterUserUuid: string },
  ) {
    const workflow = await prisma.approvalWorkflow.findFirst({
      where: { tenantId, uuid: data.workflowUuid, isActive: true },
    });
    if (!workflow) throw new GovernanceError(404, "GOV_WORKFLOW_NOT_FOUND", `Approval workflow '${data.workflowUuid}' was not found.`);
    return prisma.approvalRequest.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: data.companyUuid,
        workflowId: workflow.id,
        entityType: data.entityType,
        entityUuid: data.entityUuid,
        amount: data.amount,
        status: ApprovalRequestStatus.Pending,
        submitterUserUuid: data.submitterUserUuid,
      },
      include: { workflow: { select: { uuid: true } } },
    });
  }

  async decideRequest(
    tenantId: bigint,
    requestUuid: string,
    approverUserUuid: string,
    decision: "APPROVE" | "REJECT",
    decisionNotes?: string | null,
  ) {
    const existing = await prisma.approvalRequest.findFirst({
      where: { tenantId, uuid: requestUuid },
      include: { workflow: { select: { uuid: true } } },
    });
    if (!existing) throw new GovernanceError(404, "GOV_REQUEST_NOT_FOUND", `Approval request '${requestUuid}' was not found.`);
    if (existing.status !== ApprovalRequestStatus.Pending) {
      throw new GovernanceError(409, "GOV_INVALID_STATUS", "Only PENDING approval requests can be decided.");
    }
    if (existing.submitterUserUuid === approverUserUuid) {
      throw new GovernanceError(403, "GOV_SELF_APPROVAL_FORBIDDEN", "Submitter cannot approve or reject their own request (APR-002).");
    }
    return prisma.approvalRequest.update({
      where: { id: existing.id },
      data: {
        status: decision === "APPROVE" ? ApprovalRequestStatus.Approved : ApprovalRequestStatus.Rejected,
        approverUserUuid,
        decisionNotes: decisionNotes ?? null,
        decidedAt: new Date(),
      },
      include: { workflow: { select: { uuid: true } } },
    });
  }

  async listDelegations(tenantId: bigint, companyUuid: string) {
    return prisma.delegation.findMany({
      where: { tenantId, companyUuid },
      orderBy: [{ startDate: "desc" }],
    });
  }

  async createDelegation(
    tenantId: bigint,
    data: { companyUuid: string; delegatorUserUuid: string; delegateUserUuid: string; scope: string; startDate: Date; endDate: Date; reason?: string | null },
  ) {
    return prisma.delegation.create({
      data: { uuid: randomUUID(), tenantId, ...data },
    });
  }

  async deactivateDelegation(tenantId: bigint, uuid: string) {
    const existing = await prisma.delegation.findFirst({ where: { tenantId, uuid } });
    if (!existing) throw new GovernanceError(404, "GOV_DELEGATION_NOT_FOUND", `Delegation '${uuid}' was not found.`);
    return prisma.delegation.update({ where: { id: existing.id }, data: { isActive: false } });
  }
}

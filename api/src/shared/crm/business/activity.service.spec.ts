import {
  cancelActivity,
  completeActivity,
  createActivity,
  getActivity,
  listActivitiesByCompany,
  updateActivity,
} from "./activity.service";
import { ActivityStatus } from "../domain/enums/activity-status.enum";
import { ActivityType } from "../domain/enums/activity-type.enum";
import {
  ActivityImmutableError,
  ActivityNotFoundError,
  ActivityValidationError,
  InvalidActivityStatusTransitionError,
  PermissionDeniedError,
} from "../domain/errors/crm.errors";
import {
  ACTIVITY_UUID,
  ACTOR_USER_UUID,
  buildActivity,
  buildLead,
  buildOpportunity,
  COMPANY_UUID,
  createCrmDeps,
  CRM_CUSTOMER_UUID,
  LEAD_UUID,
  OPPORTUNITY_UUID,
} from "./test-support/fixtures";

const TENANT_ID = 1n;

describe("Activity service (Ch.73, ACT-001, ACT-002, ADR-034)", () => {
  it("enforces exactly one parent entity (ACT-001) and required assignedUserUuid (ACT-002)", async () => {
    const deps = createCrmDeps();
    const opp = buildOpportunity();
    deps.repository.findOpportunityByUuid.mockResolvedValue(opp);
    deps.repository.createActivity.mockImplementation(async (_t, props) =>
      buildActivity({
        opportunityId: props.opportunityId ?? null,
        leadId: props.leadId ?? null,
        crmCustomerUuid: props.crmCustomerUuid ?? null,
        activityType: props.activityType,
        activityDate: props.activityDate,
      }),
    );

    // 0 parents -> rejected
    await expect(
      createActivity(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: COMPANY_UUID,
          activityType: ActivityType.Call,
          subject: "Orphan call",
          activityDate: new Date("2027-04-01T00:00:00.000Z"),
          assignedUserUuid: ACTOR_USER_UUID,
        },
        deps,
      ),
    ).rejects.toThrow(ActivityValidationError);

    // 2 parents -> rejected
    await expect(
      createActivity(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: COMPANY_UUID,
          leadUuid: LEAD_UUID,
          opportunityUuid: OPPORTUNITY_UUID,
          activityType: ActivityType.Meeting,
          subject: "Ambiguous meeting",
          activityDate: new Date("2027-04-01T00:00:00.000Z"),
          assignedUserUuid: ACTOR_USER_UUID,
        },
        deps,
      ),
    ).rejects.toThrow(ActivityValidationError);

    // Retroactive past date allowed (Ch.73.12)
    const pastDate = new Date("2025-01-10T00:00:00.000Z");
    const logged = await createActivity(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        companyUuid: COMPANY_UUID,
        opportunityUuid: OPPORTUNITY_UUID,
        activityType: ActivityType.Call,
        subject: "Retroactive call",
        activityDate: pastDate,
        assignedUserUuid: ACTOR_USER_UUID,
      },
      deps,
    );
    expect(logged.status).toBe(ActivityStatus.Scheduled);
    expect(logged.opportunityId).toBe(opp.id);
    expect(logged.activityDate).toEqual(pastDate);

    // Works with CRM Customer reference (Ch.74 placeholder)
    const custAct = await createActivity(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        companyUuid: COMPANY_UUID,
        crmCustomerUuid: CRM_CUSTOMER_UUID,
        activityType: ActivityType.Email,
        subject: "Check-in email",
        activityDate: new Date("2027-04-05T00:00:00.000Z"),
        assignedUserUuid: ACTOR_USER_UUID,
      },
      deps,
    );
    expect(custAct.crmCustomerUuid).toBe(CRM_CUSTOMER_UUID);
  });

  it("completes and cancels Scheduled Activities, blocks terminal edits, and enforces AUTHZ-003", async () => {
    const deps = createCrmDeps();
    deps.repository.findActivityByUuid.mockResolvedValue(buildActivity({ status: ActivityStatus.Scheduled }));
    deps.repository.updateActivity.mockImplementation(async (_t, _u, props) =>
      buildActivity({
        status: props.status ?? ActivityStatus.Completed,
        outcome: props.outcome ?? null,
        notes: props.notes ?? null,
      }),
    );

    const completed = await completeActivity(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        activityUuid: ACTIVITY_UUID,
        outcome: "Follow-up meeting scheduled",
      },
      deps,
    );
    expect(completed.status).toBe(ActivityStatus.Completed);
    expect(completed.outcome).toBe("Follow-up meeting scheduled");

    deps.repository.findActivityByUuid.mockResolvedValue(buildActivity({ status: ActivityStatus.Completed }));
    await expect(
      updateActivity(
        { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, activityUuid: ACTIVITY_UUID, subject: "Edit" },
        deps,
      ),
    ).rejects.toThrow(ActivityImmutableError);
    await expect(
      cancelActivity({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, activityUuid: ACTIVITY_UUID }, deps),
    ).rejects.toThrow(InvalidActivityStatusTransitionError);

    deps.repository.findActivityByUuid.mockResolvedValue(buildActivity({ status: ActivityStatus.Scheduled }));
    const cancelled = await cancelActivity(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, activityUuid: ACTIVITY_UUID, notes: "Prospect rescheduled" },
      deps,
    );
    expect(cancelled.status).toBe(ActivityStatus.Cancelled);

    deps.repository.findLeadByUuid.mockResolvedValue(buildLead());
    deps.repository.listActivitiesByCompany.mockResolvedValue([buildActivity()]);
    await listActivitiesByCompany(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: COMPANY_UUID, leadUuid: LEAD_UUID },
      deps,
    );
    expect(deps.repository.listActivitiesByCompany).toHaveBeenCalledWith(
      TENANT_ID,
      COMPANY_UUID,
      expect.objectContaining({ leadId: 1n }),
    );

    deps.repository.findActivityByUuid.mockResolvedValue(null);
    await expect(
      getActivity({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, activityUuid: "missing" }, deps),
    ).rejects.toThrow(ActivityNotFoundError);

    const noPerm = createCrmDeps([]);
    await expect(
      listActivitiesByCompany({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: COMPANY_UUID }, noPerm),
    ).rejects.toThrow(PermissionDeniedError);
  });
});

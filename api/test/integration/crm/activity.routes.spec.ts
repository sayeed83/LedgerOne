import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createActivityRouter } from "../../../src/shared/crm";
import {
  ACTIVITY_PERMISSIONS,
  ActivityPermissionKey,
} from "../../../src/shared/crm/business/activity-authorization";
import { CrmDependencies } from "../../../src/shared/crm/business/crm.composition";
import { ActivityStatus } from "../../../src/shared/crm/domain/enums/activity-status.enum";
import { ActivityType } from "../../../src/shared/crm/domain/enums/activity-type.enum";
import {
  ACTIVITY_UUID,
  ACTOR_USER_UUID,
  buildActivity,
  buildOpportunity,
  COMPANY_UUID,
  createCrmDeps,
  OPPORTUNITY_UUID,
} from "../../../src/shared/crm/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(ACTIVITY_PERMISSIONS) as ActivityPermissionKey[];

function buildApp(deps: CrmDependencies) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: ACTOR_USER_UUID, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/activities", createActivityRouter(deps));
  return app;
}

describe("Activity routes (Ch.73, ADR-034)", () => {
  it("POST /api/v1/activities schedules an Activity (201) without internal IDs", async () => {
    const deps = createCrmDeps([ACTIVITY_PERMISSIONS.create]);
    deps.repository.findOpportunityByUuid.mockResolvedValue(buildOpportunity());
    deps.repository.createActivity.mockResolvedValue(buildActivity());

    const res = await request(buildApp(deps)).post("/api/v1/activities").send({
      companyUuid: COMPANY_UUID,
      opportunityUuid: OPPORTUNITY_UUID,
      activityType: ActivityType.Call,
      subject: "Discovery call",
      activityDate: "2027-04-10",
      assignedUserUuid: ACTOR_USER_UUID,
    });

    expect(res.status).toBe(201);
    expect(res.body.data.parentType).toBe("OPPORTUNITY");
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.opportunityId).toBeUndefined();
  });

  it("complete and cancel endpoints transition Scheduled Activities", async () => {
    const deps = createCrmDeps(ALL_KEYS);
    deps.repository.findActivityByUuid.mockResolvedValue(buildActivity({ status: ActivityStatus.Scheduled }));
    deps.repository.updateActivity.mockImplementation(async (_t, _u, props) =>
      buildActivity({ status: props.status ?? ActivityStatus.Completed, outcome: props.outcome ?? null }),
    );

    const completed = await request(buildApp(deps))
      .post(`/api/v1/activities/${ACTIVITY_UUID}/complete`)
      .send({ outcome: "Confirmed next meeting" });
    expect(completed.status).toBe(200);
    expect(completed.body.data.status).toBe(ActivityStatus.Completed);

    const cancelled = await request(buildApp(deps))
      .post(`/api/v1/activities/${ACTIVITY_UUID}/cancel`)
      .send({ notes: "Cancelled by prospect" });
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data.status).toBe(ActivityStatus.Cancelled);
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = createCrmDeps([]);
    const res = await request(buildApp(deps))
      .get("/api/v1/activities")
      .query({ companyUuid: COMPANY_UUID });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listActivitiesByCompany).not.toHaveBeenCalled();
  });
});

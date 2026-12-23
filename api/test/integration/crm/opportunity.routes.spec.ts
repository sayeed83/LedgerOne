import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createOpportunityRouter } from "../../../src/shared/crm";
import { CrmDependencies } from "../../../src/shared/crm/business/crm.composition";
import {
  OPPORTUNITY_PERMISSIONS,
  OpportunityPermissionKey,
} from "../../../src/shared/crm/business/opportunity-authorization";
import { LeadStatus } from "../../../src/shared/crm/domain/enums/lead-status.enum";
import { OpportunityLossReason } from "../../../src/shared/crm/domain/enums/opportunity-loss-reason.enum";
import { OpportunityStage } from "../../../src/shared/crm/domain/enums/opportunity-stage.enum";
import {
  ACTOR_USER_UUID,
  buildLead,
  buildOpportunity,
  COMPANY_UUID,
  createCrmDeps,
  CURRENCY_UUID,
  futureDate,
  LEAD_UUID,
  OPPORTUNITY_UUID,
  SALES_ORDER_UUID,
} from "../../../src/shared/crm/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(OPPORTUNITY_PERMISSIONS) as OpportunityPermissionKey[];
const CLOSE_DATE = futureDate(30).toISOString().slice(0, 10);

function buildApp(deps: CrmDependencies) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: ACTOR_USER_UUID, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/opportunities", createOpportunityRouter(deps));
  return app;
}

describe("Opportunity routes (Ch.72, ADR-033)", () => {
  it("POST /api/v1/opportunities creates an Opportunity (201) without internal IDs", async () => {
    const deps = createCrmDeps([OPPORTUNITY_PERMISSIONS.create]);
    deps.repository.createOpportunity.mockResolvedValue(buildOpportunity());

    const res = await request(buildApp(deps)).post("/api/v1/opportunities").send({
      companyUuid: COMPANY_UUID,
      title: "Regional Hardware Store",
      currencyUuid: CURRENCY_UUID,
      estimatedValue: "50000",
      expectedCloseDate: CLOSE_DATE,
    });

    expect(res.status).toBe(201);
    expect(res.body.data.stage).toBe(OpportunityStage.Qualification);
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.leadId).toBeUndefined();
  });

  it("POST /api/v1/opportunities/from-lead converts a Qualified Lead atomically", async () => {
    const deps = createCrmDeps([OPPORTUNITY_PERMISSIONS.create]);
    deps.repository.findLeadByUuid.mockResolvedValue(buildLead({ status: LeadStatus.Qualified }));
    deps.repository.createOpportunity.mockResolvedValue(buildOpportunity({ leadId: 1n }));

    const res = await request(buildApp(deps)).post("/api/v1/opportunities/from-lead").send({
      leadUuid: LEAD_UUID,
      title: "Acme Deal",
      currencyUuid: CURRENCY_UUID,
      estimatedValue: "50000",
      expectedCloseDate: CLOSE_DATE,
    });

    expect(res.status).toBe(201);
    expect(deps.repository.updateLead).toHaveBeenCalled();
  });

  it("stage, win, and lose endpoints work and enforce lossReason (OPP-003, OPP-004)", async () => {
    const deps = createCrmDeps(ALL_KEYS);
    deps.repository.findOpportunityByUuid.mockResolvedValue(buildOpportunity());
    deps.repository.updateOpportunity.mockImplementation(async (_t, _u, props) =>
      buildOpportunity({
        stage: props.stage ?? OpportunityStage.Negotiation,
        probabilityPercent: props.probabilityPercent ?? "70.00",
        weightedValue: props.weightedValue ?? "35000.0000",
        salesOrderUuid: props.salesOrderUuid ?? null,
        lossReason: props.lossReason ?? null,
      }),
    );

    const staged = await request(buildApp(deps))
      .post(`/api/v1/opportunities/${OPPORTUNITY_UUID}/stage`)
      .send({ stage: OpportunityStage.Negotiation });
    expect(staged.status).toBe(200);
    expect(staged.body.data.weightedValue).toBe("35000.0000");

    const missingLossReason = await request(buildApp(deps))
      .post(`/api/v1/opportunities/${OPPORTUNITY_UUID}/lose`)
      .send({});
    expect(missingLossReason.status).toBe(422);

    const lost = await request(buildApp(deps))
      .post(`/api/v1/opportunities/${OPPORTUNITY_UUID}/lose`)
      .send({ lossReason: OpportunityLossReason.Competitor });
    expect(lost.status).toBe(200);
    expect(lost.body.data.stage).toBe(OpportunityStage.Lost);

    const won = await request(buildApp(deps))
      .post(`/api/v1/opportunities/${OPPORTUNITY_UUID}/win`)
      .send({ salesOrderUuid: SALES_ORDER_UUID });
    expect(won.status).toBe(200);
    expect(won.body.data.stage).toBe(OpportunityStage.Won);
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = createCrmDeps([]);
    const res = await request(buildApp(deps))
      .get("/api/v1/opportunities")
      .query({ companyUuid: COMPANY_UUID });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listOpportunitiesByCompany).not.toHaveBeenCalled();
  });
});

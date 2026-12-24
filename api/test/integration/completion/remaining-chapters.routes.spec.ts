import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import {
  createApprovalWorkflowRouter,
  createBusinessLocationRouter,
  createDelegationRouter,
  createTimeZoneRouter,
} from "../../../src/shared/governance";
import { GovernanceRepository } from "../../../src/shared/governance/repository/governance.repository";
import { GovernanceError } from "../../../src/shared/governance/domain/entities/governance.types";
import { createAccountingExtRouter } from "../../../src/shared/accounting-ext";
import { AccountingExtRepository } from "../../../src/shared/accounting-ext/repository/accounting-ext.repository";
import { AccountingExtError } from "../../../src/shared/accounting-ext/domain/accounting-ext.types";
import { createInventoryExtRouter } from "../../../src/shared/inventory-ext";
import { InventoryExtRepository } from "../../../src/shared/inventory-ext/repository/inventory-ext.repository";
import { InventoryExtError } from "../../../src/shared/inventory-ext/domain/inventory-ext.types";

const TENANT_ID = 1n;
const COMPANY_UUID = "11111111-1111-4111-8111-111111111111";
const USER_UUID = "22222222-2222-4222-8222-222222222222";
const OTHER_UUID = "33333333-3333-4333-8333-333333333333";
const allowAll = { hasPermission: jest.fn(async () => true) };

function buildApp() {
  const govRepo = {
    listTimeZones: jest.fn(async () => []),
    createTimeZone: jest.fn(async (_t, d) => ({ uuid: OTHER_UUID, ...d, createdAt: new Date(), updatedAt: new Date() })),
    listLocations: jest.fn(async () => []),
    createLocation: jest.fn(async (_t, d) => ({ uuid: OTHER_UUID, ...d, branchUuid: null, addressLine2: null, city: null, region: null, postalCode: null, defaultTaxGroupUuid: null, isActive: true, createdAt: new Date() })),
    listWorkflows: jest.fn(async () => []),
    createWorkflow: jest.fn(async (_t, d) => ({ uuid: OTHER_UUID, ...d, isActive: true, thresholdAmount: { toFixed: () => d.thresholdAmount } })),
    listRequests: jest.fn(async () => []),
    createRequest: jest.fn(async () => { throw new Error("unused"); }),
    decideRequest: jest.fn(async () => { throw new GovernanceError(403, "GOV_SELF_APPROVAL_FORBIDDEN", "Submitter cannot approve own request."); }),
    listDelegations: jest.fn(async () => []),
    createDelegation: jest.fn(async (_t, d) => ({ uuid: OTHER_UUID, ...d, reason: null, isActive: true })),
    deactivateDelegation: jest.fn(async () => ({ uuid: OTHER_UUID, isActive: false })),
  } as unknown as GovernanceRepository;

  const accRepo = {
    getCashFlowSummary: jest.fn(async () => ({ companyUuid: COMPANY_UUID, operatingCashFlow: "5000.0000", investingCashFlow: "-1000.0000", financingCashFlow: "2000.0000", netCashChange: "6000.0000", generatedAt: new Date().toISOString() })),
    upsertFinancialClosing: jest.fn(async () => { throw new AccountingExtError(422, "ACC_EXT_CLOSING_INCOMPLETE", "Checklist incomplete."); }),
  } as unknown as AccountingExtRepository;

  const invRepo = {
    createSerialNumber: jest.fn(async () => { throw new InventoryExtError(409, "INV_EXT_SERIAL_EXISTS", "Duplicate serial."); }),
    issueValuation: jest.fn(async () => ({ method: "FIFO", quantityIssued: "5.000000", unitCost: "10.0000", totalCost: "50.0000" })),
  } as unknown as InventoryExtRepository;

  const govDeps = { repository: govRepo, authorizationPermissionCheck: allowAll };
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: USER_UUID, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/time-zones", createTimeZoneRouter(govDeps));
  app.use("/api/v1/business-locations", createBusinessLocationRouter(govDeps));
  app.use("/api/v1/approval-workflows", createApprovalWorkflowRouter(govDeps));
  app.use("/api/v1/delegations", createDelegationRouter(govDeps));
  app.use("/api/v1/accounting-ext", createAccountingExtRouter(accRepo, allowAll));
  app.use("/api/v1/inventory-ext", createInventoryExtRouter(invRepo, allowAll));
  return app;
}

describe("Remaining chapters routes (Waves A/B/C — ADR-042/043/044)", () => {
  it("validates IANA time zone (TZ-001) and blocks self-delegation (Ch.14)", async () => {
    const app = buildApp();
    const badTz = await request(app).post("/api/v1/time-zones").send({ ianaZone: "Mars/Olympus" });
    expect(badTz.status).toBe(422);
    const okTz = await request(app).post("/api/v1/time-zones").send({ ianaZone: "Asia/Kolkata", isDefault: true });
    expect(okTz.status).toBe(201);

    const selfDlg = await request(app).post("/api/v1/delegations").send({
      companyUuid: COMPANY_UUID,
      delegateUserUuid: USER_UUID,
      scope: "approval.po",
      startDate: "2026-12-24T00:00:00.000Z",
      endDate: "2026-12-31T00:00:00.000Z",
    });
    expect(selfDlg.status).toBe(422);
  });

  it("enforces APR-002 self-approval block and serves Business Locations", async () => {
    const app = buildApp();
    const loc = await request(app).post("/api/v1/business-locations").send({
      companyUuid: COMPANY_UUID,
      name: "HQ Mumbai",
      locationType: "REGISTERED",
      addressLine1: "123 MG Road",
      countryCode: "IN",
    });
    expect(loc.status).toBe(201);
    const decide = await request(app).post(`/api/v1/approval-workflows/requests/${OTHER_UUID}/decide`).send({ decision: "APPROVE" });
    expect(decide.status).toBe(403);
  });

  it("serves Cash Flow (Ch.27) and guards incomplete Financial Closing (Ch.32)", async () => {
    const app = buildApp();
    const cf = await request(app).get(`/api/v1/accounting-ext/cash-flow?companyUuid=${COMPANY_UUID}`);
    expect(cf.status).toBe(200);
    expect(cf.body.data.netCashChange).toBe("6000.0000");

    const close = await request(app).put("/api/v1/accounting-ext/closings").send({
      companyUuid: COMPANY_UUID,
      fiscalPeriodUuid: OTHER_UUID,
      trialBalanceOk: true,
      fxRevaluedOk: false,
      bankReconciledOk: true,
      closePeriod: true,
    });
    expect(close.status).toBe(422);
  });

  it("enforces Serial uniqueness (SER-001) and simulates FIFO valuation (VAL-002)", async () => {
    const app = buildApp();
    const dupSerial = await request(app).post("/api/v1/inventory-ext/serial-numbers").send({
      companyUuid: COMPANY_UUID,
      productUuid: OTHER_UUID,
      serialNumber: "SN-001",
    });
    expect(dupSerial.status).toBe(409);

    const val = await request(app).post("/api/v1/inventory-ext/valuations/simulate-issue").send({
      companyUuid: COMPANY_UUID,
      productUuid: OTHER_UUID,
      quantity: 5,
    });
    expect(val.status).toBe(200);
    expect(val.body.data.totalCost).toBe("50.0000");
  });
});

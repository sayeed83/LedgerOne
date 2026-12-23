import {
  createOpportunity,
  createOpportunityFromLead,
  getOpportunity,
  listOpportunitiesByCompany,
  loseOpportunity,
  updateOpportunity,
  updateOpportunityStage,
  winOpportunity,
} from "./opportunity.service";
import { LeadStatus } from "../domain/enums/lead-status.enum";
import { OpportunityLossReason } from "../domain/enums/opportunity-loss-reason.enum";
import { OpportunityStage } from "../domain/enums/opportunity-stage.enum";
import {
  InvalidLeadStatusTransitionError,
  OpportunityImmutableError,
  OpportunityNotFoundError,
  OpportunityValidationError,
  PermissionDeniedError,
} from "../domain/errors/crm.errors";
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
  SALES_QUOTATION_UUID,
} from "./test-support/fixtures";

const TENANT_ID = 1n;

describe("Opportunity service (Ch.72, OPP-001–OPP-004, Example 72.11, ADR-033)", () => {
  it("creates Opportunity with positive value, non-past close date, and stage weighting (OPP-001, OPP-002)", async () => {
    const deps = createCrmDeps();
    deps.repository.createOpportunity.mockImplementation(async (_t, props) =>
      buildOpportunity({
        title: props.title,
        estimatedValue: props.estimatedValue,
        probabilityPercent: props.probabilityPercent,
        weightedValue: props.weightedValue,
      }),
    );

    const created = await createOpportunity(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        companyUuid: COMPANY_UUID,
        title: "Regional Hardware Store",
        currencyUuid: CURRENCY_UUID,
        estimatedValue: "50000",
        expectedCloseDate: futureDate(30),
      },
      deps,
    );
    expect(created.estimatedValue).toBe("50000.0000");
    expect(created.probabilityPercent).toBe("10.00");
    expect(created.weightedValue).toBe("5000.0000");

    await expect(
      createOpportunity(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: COMPANY_UUID,
          title: "Zero Deal",
          currencyUuid: CURRENCY_UUID,
          estimatedValue: "0",
          expectedCloseDate: futureDate(10),
        },
        deps,
      ),
    ).rejects.toThrow(OpportunityValidationError);

    await expect(
      createOpportunity(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: COMPANY_UUID,
          title: "Past Deal",
          currencyUuid: CURRENCY_UUID,
          estimatedValue: "1000",
          expectedCloseDate: new Date("2020-01-01T00:00:00.000Z"),
        },
        deps,
      ),
    ).rejects.toThrow(OpportunityValidationError);
  });

  it("computes Negotiation weighted forecast ($50,000 * 70% = $35,000 — Example 72.11) and allows skipping stages", async () => {
    const deps = createCrmDeps();
    deps.repository.findOpportunityByUuid.mockResolvedValue(
      buildOpportunity({ stage: OpportunityStage.Qualification, estimatedValue: "50000.0000" }),
    );
    deps.repository.updateOpportunity.mockImplementation(async (_t, _u, props) =>
      buildOpportunity({
        stage: props.stage ?? OpportunityStage.Negotiation,
        probabilityPercent: props.probabilityPercent ?? "70.00",
        weightedValue: props.weightedValue ?? "35000.0000",
      }),
    );

    const moved = await updateOpportunityStage(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        opportunityUuid: OPPORTUNITY_UUID,
        stage: OpportunityStage.Negotiation,
      },
      deps,
    );
    expect(moved.stage).toBe(OpportunityStage.Negotiation);
    expect(moved.probabilityPercent).toBe("70.00");
    expect(moved.weightedValue).toBe("35000.0000");

    await expect(
      updateOpportunityStage(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          opportunityUuid: OPPORTUNITY_UUID,
          stage: OpportunityStage.Won,
        },
        deps,
      ),
    ).rejects.toThrow(OpportunityValidationError);
  });

  it("atomically converts a Qualified Lead (LED-002) and blocks unconverted states", async () => {
    const deps = createCrmDeps();
    deps.repository.findLeadByUuid.mockResolvedValue(buildLead({ status: LeadStatus.Contacted }));
    await expect(
      createOpportunityFromLead(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          leadUuid: LEAD_UUID,
          title: "Acme Deal",
          currencyUuid: CURRENCY_UUID,
          estimatedValue: "25000",
          expectedCloseDate: futureDate(15),
        },
        deps,
      ),
    ).rejects.toThrow(InvalidLeadStatusTransitionError);

    const qualifiedLead = buildLead({ status: LeadStatus.Qualified });
    deps.repository.findLeadByUuid.mockResolvedValue(qualifiedLead);
    deps.repository.createOpportunity.mockResolvedValue(buildOpportunity({ leadId: qualifiedLead.id }));
    const created = await createOpportunityFromLead(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        leadUuid: LEAD_UUID,
        title: "Acme Deal",
        currencyUuid: CURRENCY_UUID,
        estimatedValue: "50000",
        expectedCloseDate: futureDate(15),
      },
      deps,
    );
    expect(created.uuid).toBe(OPPORTUNITY_UUID);
    expect(deps.repository.updateLead).toHaveBeenCalledWith(
      TENANT_ID,
      LEAD_UUID,
      expect.objectContaining({ status: LeadStatus.Converted, convertedOpportunityUuid: OPPORTUNITY_UUID }),
      "fake-tx",
    );
  });

  it("closes Won (OPP-004 optional Sales refs) and Lost (OPP-003 lossReason), blocks edits when closed, and enforces AUTHZ-003", async () => {
    const deps = createCrmDeps();
    deps.repository.findOpportunityByUuid.mockResolvedValue(buildOpportunity({ stage: OpportunityStage.Negotiation }));
    deps.repository.updateOpportunity.mockImplementation(async (_t, _u, props) =>
      buildOpportunity({
        stage: props.stage ?? OpportunityStage.Won,
        probabilityPercent: props.probabilityPercent ?? "100.00",
        weightedValue: props.weightedValue ?? "50000.0000",
        salesQuotationUuid: props.salesQuotationUuid ?? null,
        salesOrderUuid: props.salesOrderUuid ?? null,
        lossReason: props.lossReason ?? null,
        lossNotes: props.lossNotes ?? null,
      }),
    );

    const won = await winOpportunity(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        opportunityUuid: OPPORTUNITY_UUID,
        salesQuotationUuid: SALES_QUOTATION_UUID,
        salesOrderUuid: SALES_ORDER_UUID,
      },
      deps,
    );
    expect(won.stage).toBe(OpportunityStage.Won);
    expect(won.weightedValue).toBe("50000.0000");
    expect(won.salesQuotationUuid).toBe(SALES_QUOTATION_UUID);

    const lost = await loseOpportunity(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        opportunityUuid: OPPORTUNITY_UUID,
        lossReason: OpportunityLossReason.Price,
        lossNotes: "Competitor undercut by 15%",
      },
      deps,
    );
    expect(lost.stage).toBe(OpportunityStage.Lost);
    expect(lost.weightedValue).toBe("0.0000");
    expect(lost.lossReason).toBe(OpportunityLossReason.Price);

    deps.repository.findOpportunityByUuid.mockResolvedValue(buildOpportunity({ stage: OpportunityStage.Won }));
    await expect(
      updateOpportunity(
        { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, opportunityUuid: OPPORTUNITY_UUID, title: "Edit" },
        deps,
      ),
    ).rejects.toThrow(OpportunityImmutableError);

    deps.repository.findOpportunityByUuid.mockResolvedValue(null);
    await expect(
      getOpportunity({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, opportunityUuid: "missing" }, deps),
    ).rejects.toThrow(OpportunityNotFoundError);

    const noPerm = createCrmDeps([]);
    await expect(
      listOpportunitiesByCompany({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: COMPANY_UUID }, noPerm),
    ).rejects.toThrow(PermissionDeniedError);
  });
});

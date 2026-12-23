import {
  contactLead,
  convertLead,
  createLead,
  disqualifyLead,
  getLead,
  listLeadsByCompany,
  qualifyLead,
  updateLead,
} from "./lead.service";
import { LeadSource } from "../domain/enums/lead-source.enum";
import { LeadStatus } from "../domain/enums/lead-status.enum";
import {
  InvalidLeadStatusTransitionError,
  LeadImmutableError,
  LeadNotFoundError,
  LeadValidationError,
  PermissionDeniedError,
} from "../domain/errors/crm.errors";
import {
  ACTOR_USER_UUID,
  buildLead,
  COMPANY_UUID,
  createCrmDeps,
  LEAD_UUID,
  OPPORTUNITY_UUID,
} from "./test-support/fixtures";

const TENANT_ID = 1n;

describe("Lead service (Ch.71, LED-001–LED-003, ADR-032)", () => {
  it("creates a Lead with mandatory source and at least one contact method (LED-001, Ch.71.8)", async () => {
    const deps = createCrmDeps();
    deps.repository.createLead.mockImplementation(async (_t, props) =>
      buildLead({
        fullName: props.fullName,
        email: props.email ?? null,
        phone: props.phone ?? null,
        source: props.source,
      }),
    );

    const created = await createLead(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        companyUuid: COMPANY_UUID,
        fullName: "Priya Nair",
        email: "priya@acme.example",
        source: LeadSource.Website,
      },
      deps,
    );

    expect(created.status).toBe(LeadStatus.New);
    expect(created.source).toBe(LeadSource.Website);

    await expect(
      createLead(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: COMPANY_UUID,
          fullName: "No Contact",
          email: "   ",
          phone: null,
          source: LeadSource.Referral,
        },
        deps,
      ),
    ).rejects.toThrow(LeadValidationError);
  });

  it("walks full lifecycle NEW -> CONTACTED -> QUALIFIED -> CONVERTED and blocks skipping qualification (LED-002)", async () => {
    const deps = createCrmDeps();
    deps.repository.findLeadByUuid.mockResolvedValue(buildLead({ status: LeadStatus.New }));
    deps.repository.updateLead.mockImplementation(async (_t, _u, props) =>
      buildLead({
        status: props.status ?? LeadStatus.New,
        convertedOpportunityUuid: props.convertedOpportunityUuid ?? null,
      }),
    );

    // LED-002: cannot convert before qualification
    await expect(
      convertLead({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, leadUuid: LEAD_UUID }, deps),
    ).rejects.toThrow(InvalidLeadStatusTransitionError);

    const contacted = await contactLead({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, leadUuid: LEAD_UUID }, deps);
    expect(contacted.status).toBe(LeadStatus.Contacted);

    deps.repository.findLeadByUuid.mockResolvedValue(buildLead({ status: LeadStatus.Contacted }));
    const qualified = await qualifyLead({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, leadUuid: LEAD_UUID }, deps);
    expect(qualified.status).toBe(LeadStatus.Qualified);

    deps.repository.findLeadByUuid.mockResolvedValue(buildLead({ status: LeadStatus.Qualified }));
    const converted = await convertLead(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, leadUuid: LEAD_UUID, opportunityUuid: OPPORTUNITY_UUID },
      deps,
    );
    expect(converted.status).toBe(LeadStatus.Converted);
    expect(converted.convertedOpportunityUuid).toBe(OPPORTUNITY_UUID);

    // Converted leads are immutable
    deps.repository.findLeadByUuid.mockResolvedValue(buildLead({ status: LeadStatus.Converted }));
    await expect(
      updateLead({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, leadUuid: LEAD_UUID, fullName: "Changed" }, deps),
    ).rejects.toThrow(LeadImmutableError);
  });

  it("retains disqualified Leads and supports re-qualification (LED-003, Ch.71.12)", async () => {
    const deps = createCrmDeps();
    deps.repository.findLeadByUuid.mockResolvedValue(buildLead({ status: LeadStatus.Contacted }));
    deps.repository.updateLead.mockImplementation(async (_t, _u, props) =>
      buildLead({
        status: props.status ?? LeadStatus.Disqualified,
        disqualificationReason: props.disqualificationReason ?? null,
      }),
    );

    const disqualified = await disqualifyLead(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, leadUuid: LEAD_UUID, reason: "No budget this quarter" },
      deps,
    );
    expect(disqualified.status).toBe(LeadStatus.Disqualified);
    expect(disqualified.disqualificationReason).toBe("No budget this quarter");

    deps.repository.findLeadByUuid.mockResolvedValue(disqualified);
    const requalified = await qualifyLead({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, leadUuid: LEAD_UUID }, deps);
    expect(requalified.status).toBe(LeadStatus.Qualified);
    expect(requalified.disqualificationReason).toBeNull();
  });

  it("prevents clearing both contact methods on edit and enforces not-found + AUTHZ-003", async () => {
    const deps = createCrmDeps();
    deps.repository.findLeadByUuid.mockResolvedValue(buildLead({ email: "a@b.com", phone: null }));
    await expect(
      updateLead({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, leadUuid: LEAD_UUID, email: null }, deps),
    ).rejects.toThrow(LeadValidationError);

    deps.repository.findLeadByUuid.mockResolvedValue(null);
    await expect(getLead({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, leadUuid: "missing" }, deps)).rejects.toThrow(
      LeadNotFoundError,
    );

    const noPerm = createCrmDeps([]);
    await expect(
      listLeadsByCompany({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: COMPANY_UUID }, noPerm),
    ).rejects.toThrow(PermissionDeniedError);
  });
});

import {
  assignCrmCustomerOwner,
  createCrmCustomer,
  getCrmCustomer,
  linkSalesCustomer,
  listCrmCustomersByCompany,
  updateCrmCustomer,
} from "./crm-customer.service";
import { CrmCommunicationPreference } from "../domain/enums/crm-communication-preference.enum";
import { LeadSource } from "../domain/enums/lead-source.enum";
import {
  CrmCustomerNotFoundError,
  CrmCustomerValidationError,
  PermissionDeniedError,
} from "../domain/errors/crm.errors";
import {
  ACTOR_USER_UUID,
  buildCrmCustomer,
  COMPANY_UUID,
  createCrmDeps,
  CRM_CUSTOMER_UUID,
  SALES_CUSTOMER_UUID,
  SECOND_OWNER_USER_UUID,
} from "./test-support/fixtures";

const TENANT_ID = 1n;

describe("CRM Customer service (Ch.74, CRC-001–CRC-003, ADR-035)", () => {
  it("creates a CRM Customer independently of Sales Customer with required owner (CRC-001, CRC-002)", async () => {
    const deps = createCrmDeps();
    deps.repository.createCrmCustomer.mockImplementation(async (_t, props) =>
      buildCrmCustomer({
        displayName: props.displayName,
        relationshipOwnerUserUuid: props.relationshipOwnerUserUuid,
        salesCustomerUuid: props.salesCustomerUuid ?? null,
        leadSource: props.leadSource ?? null,
        communicationPreference: props.communicationPreference ?? CrmCommunicationPreference.Email,
      }),
    );

    const created = await createCrmCustomer(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        companyUuid: COMPANY_UUID,
        displayName: "Regional Hardware Store",
        leadSource: LeadSource.Referral,
        communicationPreference: CrmCommunicationPreference.Phone,
        relationshipOwnerUserUuid: ACTOR_USER_UUID,
      },
      deps,
    );
    expect(created.salesCustomerUuid).toBeNull();
    expect(created.relationshipOwnerUserUuid).toBe(ACTOR_USER_UUID);
    expect(created.communicationPreference).toBe(CrmCommunicationPreference.Phone);

    await expect(
      createCrmCustomer(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: COMPANY_UUID,
          displayName: "Missing Owner",
          relationshipOwnerUserUuid: "   ",
        },
        deps,
      ),
    ).rejects.toThrow(CrmCustomerValidationError);
  });

  it("supports explicit Sales Customer cross-reference (CRC-001), owner reassignment (Ch.74.13), and AUTHZ-003", async () => {
    const deps = createCrmDeps();
    deps.repository.findCrmCustomerByUuid.mockResolvedValue(buildCrmCustomer());
    deps.repository.updateCrmCustomer.mockImplementation(async (_t, _u, props) =>
      buildCrmCustomer({
        displayName: props.displayName ?? "Regional Hardware Store",
        relationshipOwnerUserUuid: props.relationshipOwnerUserUuid ?? ACTOR_USER_UUID,
        salesCustomerUuid:
          props.salesCustomerUuid !== undefined ? props.salesCustomerUuid : null,
      }),
    );

    const linked = await linkSalesCustomer(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        crmCustomerUuid: CRM_CUSTOMER_UUID,
        salesCustomerUuid: SALES_CUSTOMER_UUID,
      },
      deps,
    );
    expect(linked.salesCustomerUuid).toBe(SALES_CUSTOMER_UUID);

    const reassigned = await assignCrmCustomerOwner(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        crmCustomerUuid: CRM_CUSTOMER_UUID,
        relationshipOwnerUserUuid: SECOND_OWNER_USER_UUID,
      },
      deps,
    );
    expect(reassigned.relationshipOwnerUserUuid).toBe(SECOND_OWNER_USER_UUID);

    const updated = await updateCrmCustomer(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        crmCustomerUuid: CRM_CUSTOMER_UUID,
        displayName: "Regional Hardware Co.",
      },
      deps,
    );
    expect(updated.displayName).toBe("Regional Hardware Co.");

    deps.repository.findCrmCustomerByUuid.mockResolvedValue(null);
    await expect(
      getCrmCustomer({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, crmCustomerUuid: "missing" }, deps),
    ).rejects.toThrow(CrmCustomerNotFoundError);

    const noPerm = createCrmDeps([]);
    await expect(
      listCrmCustomersByCompany({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: COMPANY_UUID }, noPerm),
    ).rejects.toThrow(PermissionDeniedError);
  });
});

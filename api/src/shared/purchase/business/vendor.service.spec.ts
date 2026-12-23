import {
  createVendor,
  getVendor,
  listVendorsByCompany,
  qualifyVendor,
  updateVendor,
  updateVendorBanking,
  updateVendorStatus,
} from "./vendor.service";
import { VendorStatus } from "../domain/enums/vendor-status.enum";
import {
  InvalidVendorBankingError,
  InvalidVendorStatusTransitionError,
  PermissionDeniedError,
  VendorAlreadyExistsError,
  VendorNotFoundError,
} from "../domain/errors/purchase.errors";
import { ACTOR_USER_UUID, buildVendor, createPurchaseDeps } from "./test-support/fixtures";

const TENANT_ID = 1n;

describe("Vendor service (Ch.54, VEN-001–VEN-003, ADR-017)", () => {
  it("creates a Prospect Vendor and enforces Company-level name uniqueness (VEN-001)", async () => {
    const deps = createPurchaseDeps();
    deps.repository.findVendorByName.mockResolvedValue(null);
    deps.repository.createVendor.mockResolvedValue(buildVendor());

    const created = await createVendor(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: buildVendor().companyUuid, name: "Global Steel Supplies", paymentTerms: "Net-45" },
      deps,
    );
    expect(created.status).toBe(VendorStatus.Prospect);

    deps.repository.findVendorByName.mockResolvedValue(buildVendor());
    await expect(
      createVendor(
        { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: buildVendor().companyUuid, name: "Global Steel Supplies" },
        deps,
      ),
    ).rejects.toThrow(VendorAlreadyExistsError);
  });

  it("qualifies a Prospect Vendor into Active status and stamps qualifiedAt (VEN-003)", async () => {
    const deps = createPurchaseDeps();
    const prospect = buildVendor({ status: VendorStatus.Prospect });
    deps.repository.findVendorByUuid.mockResolvedValue(prospect);
    deps.repository.updateVendor.mockImplementation(async (_t, _u, props) =>
      buildVendor({ ...prospect, status: props.status, qualifiedAt: props.qualifiedAt }),
    );

    const active = await qualifyVendor({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, vendorUuid: prospect.uuid }, deps);
    expect(active.status).toBe(VendorStatus.Active);
    expect(active.qualifiedAt).toEqual(deps.clock.now());

    deps.repository.findVendorByUuid.mockResolvedValue(active);
    await expect(
      qualifyVendor({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, vendorUuid: active.uuid }, deps),
    ).rejects.toThrow(InvalidVendorStatusTransitionError);
  });

  it("updates Vendor status (ON_HOLD / INACTIVE) and rejects invalid transitions (VEN-002)", async () => {
    const deps = createPurchaseDeps();
    deps.repository.findVendorByUuid.mockResolvedValue(buildVendor({ status: VendorStatus.Active }));
    deps.repository.updateVendor.mockImplementation(async (_t, _u, props) => buildVendor({ status: props.status }));

    const onHold = await updateVendorStatus(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, vendorUuid: buildVendor().uuid, status: VendorStatus.OnHold },
      deps,
    );
    expect(onHold.status).toBe(VendorStatus.OnHold);

    deps.repository.findVendorByUuid.mockResolvedValue(buildVendor({ status: VendorStatus.Prospect }));
    await expect(
      updateVendorStatus(
        { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, vendorUuid: buildVendor().uuid, status: VendorStatus.OnHold },
        deps,
      ),
    ).rejects.toThrow(InvalidVendorStatusTransitionError);
  });

  it("restricts banking updates with dedicated permission and validates required fields (§54.18)", async () => {
    const deniedDeps = createPurchaseDeps(["purchase.vendor.edit"]);
    await expect(
      updateVendorBanking(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          vendorUuid: buildVendor().uuid,
          bankName: "HDFC",
          bankAccountName: "Global Steel",
          bankAccountNumber: "123456",
          bankRoutingCode: "HDFC0001",
        },
        deniedDeps,
      ),
    ).rejects.toThrow(PermissionDeniedError);

    const deps = createPurchaseDeps(["purchase.vendor.edit_banking"]);
    deps.repository.findVendorByUuid.mockResolvedValue(buildVendor());
    deps.repository.updateVendor.mockImplementation(async (_t, _u, props) =>
      buildVendor({
        bankName: props.bankName,
        bankAccountName: props.bankAccountName,
        bankAccountNumber: props.bankAccountNumber,
        bankRoutingCode: props.bankRoutingCode,
        bankingVerifiedAt: props.bankingVerifiedAt,
      }),
    );

    await expect(
      updateVendorBanking(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          vendorUuid: buildVendor().uuid,
          bankName: " ",
          bankAccountName: "Global Steel",
          bankAccountNumber: "123456",
          bankRoutingCode: "HDFC0001",
        },
        deps,
      ),
    ).rejects.toThrow(InvalidVendorBankingError);

    const updated = await updateVendorBanking(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        vendorUuid: buildVendor().uuid,
        bankName: "HDFC",
        bankAccountName: "Global Steel",
        bankAccountNumber: "123456",
        bankRoutingCode: "HDFC0001",
        markVerified: true,
      },
      deps,
    );
    expect(updated.bankName).toBe("HDFC");
    expect(updated.bankingVerifiedAt).toEqual(deps.clock.now());
  });

  it("updates profile details, handles missing vendors, and enforces AUTHZ-003", async () => {
    const deps = createPurchaseDeps();
    deps.repository.findVendorByUuid.mockResolvedValue(buildVendor());
    deps.repository.findVendorByName.mockResolvedValue(null);
    deps.repository.updateVendor.mockImplementation(async (_t, _u, props) => buildVendor({ name: props.name ?? "X" }));

    const updated = await updateVendor(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, vendorUuid: buildVendor().uuid, name: "Global Steel Ltd." },
      deps,
    );
    expect(updated.name).toBe("Global Steel Ltd.");

    deps.repository.findVendorByUuid.mockResolvedValue(null);
    await expect(getVendor({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, vendorUuid: "missing" }, deps)).rejects.toThrow(
      VendorNotFoundError,
    );

    const noPerm = createPurchaseDeps([]);
    await expect(
      listVendorsByCompany({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: buildVendor().companyUuid }, noPerm),
    ).rejects.toThrow(PermissionDeniedError);
  });
});

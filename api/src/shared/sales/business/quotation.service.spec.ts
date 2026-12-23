import { createQuotation } from "./create-quotation.service";
import { getQuotation } from "./get-quotation.service";
import { listQuotationsByCompany } from "./list-quotations-by-company.service";
import { updateQuotation } from "./update-quotation.service";
import { sendQuotation } from "./send-quotation.service";
import { acceptQuotation } from "./accept-quotation.service";
import { rejectQuotation } from "./reject-quotation.service";
import { expireQuotation } from "./expire-quotation.service";
import { QUOTATION_PERMISSIONS } from "./quotation-authorization";
import { QuotationStatus } from "../domain/enums/quotation-status.enum";
import {
  InvalidQuotationStatusTransitionError,
  InvalidQuotationValidityPeriodError,
  PermissionDeniedError,
  QuotationAlreadyExistsError,
  QuotationExpiredError,
  QuotationNotExpiredError,
  QuotationPriceNotFoundError,
} from "../domain/errors/sales.errors";
import {
  ACTOR_USER_UUID,
  buildCustomer,
  buildPriceList,
  buildPriceListLine,
  buildQuotation,
  createFakeAuthorizationPermissionCheckContract,
  createPriceListLineDeps,
} from "./test-support/fixtures";

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const COMPANY_UUID = buildPriceList().companyUuid;
const CURRENCY_UUID = buildPriceList().currencyUuid;
const CUSTOMER_UUID = buildCustomer().uuid;
const PRICE_LIST_UUID = buildPriceList().uuid;
const PRODUCT_UUID = buildPriceListLine().productUuid;

function setupDeps(grantedKeys: readonly string[], nowIso = "2027-02-15T12:00:00.000Z") {
  const deps = createPriceListLineDeps({ now: new Date(nowIso) });
  deps.authorizationPermissionCheck = createFakeAuthorizationPermissionCheckContract(grantedKeys);
  (deps.repository.findCustomerByUuid as jest.Mock).mockResolvedValue(buildCustomer());
  (deps.repository.findQuotationByNumber as jest.Mock).mockResolvedValue(null);
  (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([
    buildPriceListLine({
      price: "0.06",
      minimumQuantity: "100",
      effectiveStartDate: day("2027-01-01"),
      effectiveEndDate: null,
    }),
  ]);
  (deps.repository.createQuotation as jest.Mock).mockResolvedValue(buildQuotation());
  (deps.repository.updateQuotation as jest.Mock).mockImplementation(async (_t, _u, props) =>
    buildQuotation({ ...(props.status ? { status: props.status } : {}) }),
  );
  return deps;
}

describe("Quotation Business services (Ch.47, ADR-010)", () => {
  it("creates a Draft Quotation resolving unit price from the Price List", async () => {
    const deps = setupDeps([QUOTATION_PERMISSIONS.create]);

    const result = await createQuotation(
      {
        tenantId: 1n,
        userUuid: ACTOR_USER_UUID,
        companyUuid: COMPANY_UUID,
        customerUuid: CUSTOMER_UUID,
        quotationNumber: "QTN-2027-001",
        currencyUuid: CURRENCY_UUID,
        quotationDate: day("2027-02-15"),
        validUntil: day("2027-03-17"),
        lines: [{ productUuid: PRODUCT_UUID, priceListUuid: PRICE_LIST_UUID, quantity: "1000" }],
      },
      deps,
    );

    expect(result.status).toBe(QuotationStatus.Draft);
    expect(deps.repository.createQuotation).toHaveBeenCalledWith(
      1n,
      expect.objectContaining({
        quotationNumber: "QTN-2027-001",
        revisionNumber: 1,
        previousQuotationId: null,
      }),
      [
        expect.objectContaining({
          productUuid: PRODUCT_UUID,
          priceListUuid: PRICE_LIST_UUID,
          quantity: "1000",
          unitPrice: "0.06",
          isManualPrice: false,
        }),
      ],
    );
  });

  it("increments revisionNumber when referencing previousQuotationUuid", async () => {
    const deps = setupDeps([QUOTATION_PERMISSIONS.create]);
    (deps.repository.findQuotationByUuid as jest.Mock).mockResolvedValue(buildQuotation({ id: 40n, revisionNumber: 2 }));

    await createQuotation(
      {
        tenantId: 1n,
        userUuid: ACTOR_USER_UUID,
        companyUuid: COMPANY_UUID,
        customerUuid: CUSTOMER_UUID,
        quotationNumber: "QTN-2027-001-R3",
        currencyUuid: CURRENCY_UUID,
        quotationDate: day("2027-02-15"),
        validUntil: day("2027-03-17"),
        previousQuotationUuid: buildQuotation().uuid,
        lines: [{ productUuid: PRODUCT_UUID, priceListUuid: PRICE_LIST_UUID, quantity: "1000" }],
      },
      deps,
    );

    expect(deps.repository.createQuotation).toHaveBeenCalledWith(
      1n,
      expect.objectContaining({ revisionNumber: 3, previousQuotationId: 40n }),
      expect.any(Array),
    );
  });

  it("requires sales.quotation.override_price when a line uses a manual price", async () => {
    const deps = setupDeps([QUOTATION_PERMISSIONS.create]);

    await expect(
      createQuotation(
        {
          tenantId: 1n,
          userUuid: ACTOR_USER_UUID,
          companyUuid: COMPANY_UUID,
          customerUuid: CUSTOMER_UUID,
          quotationNumber: "QTN-2027-002",
          currencyUuid: CURRENCY_UUID,
          quotationDate: day("2027-02-15"),
          validUntil: day("2027-03-17"),
          lines: [{ productUuid: PRODUCT_UUID, quantity: "100", isManualPrice: true, unitPrice: "0.05" }],
        },
        deps,
      ),
    ).rejects.toThrow(PermissionDeniedError);
    expect(deps.repository.createQuotation).not.toHaveBeenCalled();
  });

  it("rejects validUntil not after quotationDate and duplicate quotation numbers", async () => {
    const deps = setupDeps([QUOTATION_PERMISSIONS.create]);

    await expect(
      createQuotation(
        {
          tenantId: 1n,
          userUuid: ACTOR_USER_UUID,
          companyUuid: COMPANY_UUID,
          customerUuid: CUSTOMER_UUID,
          quotationNumber: "QTN-2027-001",
          currencyUuid: CURRENCY_UUID,
          quotationDate: day("2027-02-15"),
          validUntil: day("2027-02-15"),
          lines: [{ productUuid: PRODUCT_UUID, priceListUuid: PRICE_LIST_UUID, quantity: "100" }],
        },
        deps,
      ),
    ).rejects.toThrow(InvalidQuotationValidityPeriodError);

    (deps.repository.findQuotationByNumber as jest.Mock).mockResolvedValue(buildQuotation());
    await expect(
      createQuotation(
        {
          tenantId: 1n,
          userUuid: ACTOR_USER_UUID,
          companyUuid: COMPANY_UUID,
          customerUuid: CUSTOMER_UUID,
          quotationNumber: "QTN-2027-001",
          currencyUuid: CURRENCY_UUID,
          quotationDate: day("2027-02-15"),
          validUntil: day("2027-03-17"),
          lines: [{ productUuid: PRODUCT_UUID, priceListUuid: PRICE_LIST_UUID, quantity: "100" }],
        },
        deps,
      ),
    ).rejects.toThrow(QuotationAlreadyExistsError);
  });

  it("throws QuotationPriceNotFoundError when Price List has no applicable line", async () => {
    const deps = setupDeps([QUOTATION_PERMISSIONS.create]);
    (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([]);

    await expect(
      createQuotation(
        {
          tenantId: 1n,
          userUuid: ACTOR_USER_UUID,
          companyUuid: COMPANY_UUID,
          customerUuid: CUSTOMER_UUID,
          quotationNumber: "QTN-2027-003",
          currencyUuid: CURRENCY_UUID,
          quotationDate: day("2027-02-15"),
          validUntil: day("2027-03-17"),
          lines: [{ productUuid: PRODUCT_UUID, priceListUuid: PRICE_LIST_UUID, quantity: "100" }],
        },
        deps,
      ),
    ).rejects.toThrow(QuotationPriceNotFoundError);
  });

  it("supports get/list and blocks editing non-Draft quotations", async () => {
    const deps = setupDeps([QUOTATION_PERMISSIONS.view, QUOTATION_PERMISSIONS.edit]);
    const sent = buildQuotation({ status: QuotationStatus.Sent });
    (deps.repository.findQuotationByUuid as jest.Mock).mockResolvedValue(sent);
    (deps.repository.listQuotationsByCompany as jest.Mock).mockResolvedValue([sent]);

    expect(await getQuotation({ tenantId: 1n, userUuid: ACTOR_USER_UUID, quotationUuid: sent.uuid }, deps)).toBe(sent);
    expect(
      await listQuotationsByCompany({ tenantId: 1n, userUuid: ACTOR_USER_UUID, companyUuid: COMPANY_UUID }, deps),
    ).toEqual([sent]);
    await expect(
      updateQuotation({ tenantId: 1n, userUuid: ACTOR_USER_UUID, quotationUuid: sent.uuid, notes: "edit" }, deps),
    ).rejects.toThrow(InvalidQuotationStatusTransitionError);
  });

  it("handles Draft -> Sent -> Accepted/Rejected/Expired lifecycle and QUO-001 expiry rules", async () => {
    const deps = setupDeps([QUOTATION_PERMISSIONS.send, QUOTATION_PERMISSIONS.respond], "2027-02-15T12:00:00.000Z");
    const draft = buildQuotation({ status: QuotationStatus.Draft, validUntil: day("2027-03-01") });
    (deps.repository.findQuotationByUuid as jest.Mock).mockResolvedValue(draft);

    const sent = await sendQuotation({ tenantId: 1n, userUuid: ACTOR_USER_UUID, quotationUuid: draft.uuid }, deps);
    expect(sent.status).toBe(QuotationStatus.Sent);

    const validSent = buildQuotation({ status: QuotationStatus.Sent, validUntil: day("2027-03-01") });
    (deps.repository.findQuotationByUuid as jest.Mock).mockResolvedValue(validSent);
    await expect(
      expireQuotation({ tenantId: 1n, userUuid: ACTOR_USER_UUID, quotationUuid: validSent.uuid }, deps),
    ).rejects.toThrow(QuotationNotExpiredError);
    expect((await acceptQuotation({ tenantId: 1n, userUuid: ACTOR_USER_UUID, quotationUuid: validSent.uuid }, deps)).status).toBe(
      QuotationStatus.Accepted,
    );
    expect((await rejectQuotation({ tenantId: 1n, userUuid: ACTOR_USER_UUID, quotationUuid: validSent.uuid }, deps)).status).toBe(
      QuotationStatus.Rejected,
    );

    const expiredSent = buildQuotation({ status: QuotationStatus.Sent, validUntil: day("2027-02-01") });
    (deps.repository.findQuotationByUuid as jest.Mock).mockResolvedValue(expiredSent);
    await expect(
      acceptQuotation({ tenantId: 1n, userUuid: ACTOR_USER_UUID, quotationUuid: expiredSent.uuid }, deps),
    ).rejects.toThrow(QuotationExpiredError);
    await expect(
      rejectQuotation({ tenantId: 1n, userUuid: ACTOR_USER_UUID, quotationUuid: expiredSent.uuid }, deps),
    ).rejects.toThrow(QuotationExpiredError);
    expect((await expireQuotation({ tenantId: 1n, userUuid: ACTOR_USER_UUID, quotationUuid: expiredSent.uuid }, deps)).status).toBe(
      QuotationStatus.Expired,
    );
  });
});

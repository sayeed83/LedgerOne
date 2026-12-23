import { issueReservedStock, issueStock, receiveReturnedStock, releaseStock, reserveStock } from "./stock-reservation.service";
import { buildProduct, buildStock, createFakeInventoryRepository } from "./test-support/fixtures";

const TENANT_ID = 1n;
const COMPANY_UUID = buildProduct().companyUuid;
const WAREHOUSE_UUID = buildStock().warehouseUuid;
const PRODUCT_UUID = buildProduct().uuid;

describe("Inventory Stock reservation contract (ADR-011 §1)", () => {
  it("reserves available stock and recomputes quantityReserved and quantityAvailable", async () => {
    const repository = createFakeInventoryRepository();
    const product = buildProduct({ id: 5n, companyUuid: COMPANY_UUID });
    const stock = buildStock({
      uuid: "00000000-0000-0000-0000-000000000801",
      productId: 5n,
      quantityOnHand: "100.000000",
      quantityReserved: "10.000000",
      quantityAvailable: "90.000000",
    });
    (repository.findProductByUuid as jest.Mock).mockResolvedValue(product);
    (repository.findStockByWarehouseAndProduct as jest.Mock).mockResolvedValue(stock);

    const result = await reserveStock(
      { tenantId: TENANT_ID, companyUuid: COMPANY_UUID, warehouseUuid: WAREHOUSE_UUID, productUuid: PRODUCT_UUID, quantity: "25.5" },
      { repository },
    );

    expect(result).toEqual({ ok: true });
    expect(repository.updateStock).toHaveBeenCalledWith(TENANT_ID, stock.uuid, {
      quantityReserved: "35.500000",
      quantityAvailable: "64.500000",
    });
  });

  it("rejects reservation when available stock is insufficient", async () => {
    const repository = createFakeInventoryRepository();
    const product = buildProduct({ id: 5n, companyUuid: COMPANY_UUID });
    const stock = buildStock({
      productId: 5n,
      quantityOnHand: "10.000000",
      quantityReserved: "4.000000",
      quantityAvailable: "6.000000",
    });
    (repository.findProductByUuid as jest.Mock).mockResolvedValue(product);
    (repository.findStockByWarehouseAndProduct as jest.Mock).mockResolvedValue(stock);

    const result = await reserveStock(
      { tenantId: TENANT_ID, companyUuid: COMPANY_UUID, warehouseUuid: WAREHOUSE_UUID, productUuid: PRODUCT_UUID, quantity: "7" },
      { repository },
    );

    expect(result).toEqual({ ok: false, reason: "INSUFFICIENT_STOCK", available: "6.000000" });
    expect(repository.updateStock).not.toHaveBeenCalled();
  });

  it("releases reserved stock back to available quantity", async () => {
    const repository = createFakeInventoryRepository();
    const product = buildProduct({ id: 5n, companyUuid: COMPANY_UUID });
    const stock = buildStock({
      uuid: "00000000-0000-0000-0000-000000000801",
      productId: 5n,
      quantityOnHand: "100.000000",
      quantityReserved: "35.500000",
      quantityAvailable: "64.500000",
    });
    (repository.findProductByUuid as jest.Mock).mockResolvedValue(product);
    (repository.findStockByWarehouseAndProduct as jest.Mock).mockResolvedValue(stock);

    const result = await releaseStock(
      { tenantId: TENANT_ID, companyUuid: COMPANY_UUID, warehouseUuid: WAREHOUSE_UUID, productUuid: PRODUCT_UUID, quantity: "10" },
      { repository },
    );

    expect(result).toEqual({ ok: true });
    expect(repository.updateStock).toHaveBeenCalledWith(TENANT_ID, stock.uuid, {
      quantityReserved: "25.500000",
      quantityAvailable: "74.500000",
    });
  });

  it("rejects releasing more than currently reserved", async () => {
    const repository = createFakeInventoryRepository();
    const product = buildProduct({ id: 5n, companyUuid: COMPANY_UUID });
    const stock = buildStock({
      productId: 5n,
      quantityOnHand: "100.000000",
      quantityReserved: "5.000000",
      quantityAvailable: "95.000000",
    });
    (repository.findProductByUuid as jest.Mock).mockResolvedValue(product);
    (repository.findStockByWarehouseAndProduct as jest.Mock).mockResolvedValue(stock);

    const result = await releaseStock(
      { tenantId: TENANT_ID, companyUuid: COMPANY_UUID, warehouseUuid: WAREHOUSE_UUID, productUuid: PRODUCT_UUID, quantity: "6" },
      { repository },
    );

    expect(result).toEqual({ ok: false, reason: "RELEASE_EXCEEDS_RESERVED", reserved: "5.000000" });
    expect(repository.updateStock).not.toHaveBeenCalled();
  });

  it("issues reserved stock, records a Stock ISSUE movement, and reduces both onHand and reserved (DLV-002)", async () => {
    const repository = createFakeInventoryRepository();
    const product = buildProduct({ id: 5n, companyUuid: COMPANY_UUID });
    const stock = buildStock({
      uuid: "00000000-0000-0000-0000-000000000801",
      productId: 5n,
      quantityOnHand: "100.000000",
      quantityReserved: "40.000000",
      quantityAvailable: "60.000000",
    });
    (repository.findProductByUuid as jest.Mock).mockResolvedValue(product);
    (repository.findStockByWarehouseAndProduct as jest.Mock).mockResolvedValue(stock);
    (repository.createStockMovement as jest.Mock).mockResolvedValue({ uuid: "00000000-0000-0000-0000-000000000999" });

    const result = await issueReservedStock(
      {
        tenantId: TENANT_ID,
        companyUuid: COMPANY_UUID,
        warehouseUuid: WAREHOUSE_UUID,
        productUuid: PRODUCT_UUID,
        quantity: "25",
        referenceUuid: "00000000-0000-0000-0000-000000000888",
      },
      { repository },
    );

    expect(result).toEqual({ ok: true, stockMovementUuid: "00000000-0000-0000-0000-000000000999" });
    expect(repository.createStockMovement).toHaveBeenCalledWith(
      TENANT_ID,
      expect.objectContaining({
        movementType: "ISSUE",
        sourceWarehouseUuid: WAREHOUSE_UUID,
        referenceType: "DELIVERY",
        referenceUuid: "00000000-0000-0000-0000-000000000888",
        quantity: "25.000000",
      }),
      undefined,
    );
    expect(repository.updateStock).toHaveBeenCalledWith(
      TENANT_ID,
      stock.uuid,
      {
        quantityOnHand: "75.000000",
        quantityReserved: "15.000000",
        quantityAvailable: "60.000000",
      },
      undefined,
    );
  });

  it("receives resalable returned stock, records a Stock RECEIPT movement, and increments onHand and available (SRT-002)", async () => {
    const repository = createFakeInventoryRepository();
    const product = buildProduct({ id: 5n, companyUuid: COMPANY_UUID });
    const stock = buildStock({
      uuid: "00000000-0000-0000-0000-000000000801",
      productId: 5n,
      quantityOnHand: "75.000000",
      quantityReserved: "15.000000",
      quantityAvailable: "60.000000",
    });
    (repository.findProductByUuid as jest.Mock).mockResolvedValue(product);
    (repository.findStockByWarehouseAndProduct as jest.Mock).mockResolvedValue(stock);
    (repository.createStockMovement as jest.Mock).mockResolvedValue({ uuid: "00000000-0000-0000-0000-000000001001" });

    const result = await receiveReturnedStock(
      {
        tenantId: TENANT_ID,
        companyUuid: COMPANY_UUID,
        warehouseUuid: WAREHOUSE_UUID,
        productUuid: PRODUCT_UUID,
        quantity: "50",
        referenceUuid: "00000000-0000-0000-0000-000000001200",
      },
      { repository },
    );

    expect(result).toEqual({ ok: true, stockMovementUuid: "00000000-0000-0000-0000-000000001001" });
    expect(repository.createStockMovement).toHaveBeenCalledWith(
      TENANT_ID,
      expect.objectContaining({
        movementType: "RECEIPT",
        sourceWarehouseUuid: null,
        destinationWarehouseUuid: WAREHOUSE_UUID,
        referenceType: "SALES_RETURN",
        referenceUuid: "00000000-0000-0000-0000-000000001200",
        quantity: "50.000000",
      }),
      undefined,
    );
    expect(repository.updateStock).toHaveBeenCalledWith(
      TENANT_ID,
      stock.uuid,
      {
        quantityOnHand: "125.000000",
        quantityAvailable: "110.000000",
      },
      undefined,
    );
  });

  it("issues unreserved stock for Purchase Return, recording a Stock ISSUE movement (PRT-002)", async () => {
    const repository = createFakeInventoryRepository();
    const product = buildProduct({ id: 5n, companyUuid: COMPANY_UUID });
    const stock = buildStock({
      uuid: "00000000-0000-0000-0000-000000000801",
      productId: 5n,
      quantityOnHand: "100.000000",
      quantityReserved: "15.000000",
      quantityAvailable: "85.000000",
    });
    (repository.findProductByUuid as jest.Mock).mockResolvedValue(product);
    (repository.findStockByWarehouseAndProduct as jest.Mock).mockResolvedValue(stock);
    (repository.createStockMovement as jest.Mock).mockResolvedValue({ uuid: "00000000-0000-0000-0000-000000002699" });

    const result = await issueStock(
      {
        tenantId: TENANT_ID,
        companyUuid: COMPANY_UUID,
        warehouseUuid: WAREHOUSE_UUID,
        productUuid: PRODUCT_UUID,
        quantity: "50",
        referenceType: "PURCHASE_RETURN",
        referenceUuid: "00000000-0000-0000-0000-000000002610",
      },
      { repository },
    );

    expect(result).toEqual({ ok: true, stockMovementUuid: "00000000-0000-0000-0000-000000002699" });
    expect(repository.createStockMovement).toHaveBeenCalledWith(
      TENANT_ID,
      expect.objectContaining({
        movementType: "ISSUE",
        sourceWarehouseUuid: WAREHOUSE_UUID,
        destinationWarehouseUuid: null,
        referenceType: "PURCHASE_RETURN",
        referenceUuid: "00000000-0000-0000-0000-000000002610",
        quantity: "50.000000",
      }),
      undefined,
    );
    expect(repository.updateStock).toHaveBeenCalledWith(
      TENANT_ID,
      stock.uuid,
      {
        quantityOnHand: "50.000000",
        quantityAvailable: "35.000000",
      },
      undefined,
    );
  });
});

import { randomUUID } from "crypto";
import { prisma } from "../../../database/client";
import {
  InventoryExtError,
  SerialNumberStatus,
  StockValuationMethod,
} from "../domain/inventory-ext.types";

export class InventoryExtRepository {
  // Ch.41 Serial Numbers
  async listSerialNumbers(tenantId: bigint, companyUuid: string, productUuid?: string) {
    return prisma.serialNumber.findMany({
      where: { tenantId, companyUuid, ...(productUuid ? { productUuid } : {}) },
      include: { movementLinks: { select: { stockMovementUuid: true, createdAt: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  async createSerialNumber(
    tenantId: bigint,
    data: {
      companyUuid: string;
      productUuid: string;
      serialNumber: string;
      warehouseUuid?: string | null;
      customerUuid?: string | null;
      warrantyExpiryDate?: Date | null;
      notes?: string | null;
    },
  ) {
    const existing = await prisma.serialNumber.findFirst({
      where: { tenantId, companyUuid: data.companyUuid, serialNumber: data.serialNumber },
    });
    if (existing) {
      throw new InventoryExtError(409, "INV_EXT_SERIAL_EXISTS", `Serial number '${data.serialNumber}' already exists for this company (SER-001).`);
    }
    return prisma.serialNumber.create({
      data: { uuid: randomUUID(), tenantId, ...data, status: SerialNumberStatus.InStock },
      include: { movementLinks: { select: { stockMovementUuid: true, createdAt: true } } },
    });
  }

  async updateSerialStatus(
    tenantId: bigint,
    uuid: string,
    data: { status: SerialNumberStatus; warehouseUuid?: string | null; customerUuid?: string | null; stockMovementUuid?: string | null; notes?: string | null },
  ) {
    const existing = await prisma.serialNumber.findFirst({ where: { tenantId, uuid } });
    if (!existing) throw new InventoryExtError(404, "INV_EXT_SERIAL_NOT_FOUND", `Serial number '${uuid}' was not found.`);
    return prisma.$transaction(async (tx) => {
      if (data.stockMovementUuid) {
        await tx.stockMovementSerial.create({
          data: { uuid: randomUUID(), tenantId, stockMovementUuid: data.stockMovementUuid, serialNumberId: existing.id },
        });
      }
      return tx.serialNumber.update({
        where: { id: existing.id },
        data: {
          status: data.status,
          ...(data.warehouseUuid !== undefined ? { warehouseUuid: data.warehouseUuid } : {}),
          ...(data.customerUuid !== undefined ? { customerUuid: data.customerUuid } : {}),
          ...(data.notes !== undefined ? { notes: data.notes } : {}),
        },
        include: { movementLinks: { select: { stockMovementUuid: true, createdAt: true } } },
      });
    });
  }

  // Ch.43 Stock Valuation
  async getPolicy(tenantId: bigint, companyUuid: string) {
    return prisma.stockValuationPolicy.findFirst({ where: { tenantId, companyUuid } });
  }

  async upsertPolicy(tenantId: bigint, companyUuid: string, method: StockValuationMethod, changeReason?: string | null) {
    const existing = await prisma.stockValuationPolicy.findFirst({ where: { tenantId, companyUuid } });
    const layerCount = await prisma.stockValuationLayer.count({ where: { tenantId, companyUuid } });
    if (existing && existing.method !== method && layerCount > 0 && !changeReason?.trim()) {
      throw new InventoryExtError(
        422,
        "INV_EXT_POLICY_CHANGE_REASON_REQUIRED",
        "Changing Stock Valuation method after transactions exist requires an explicit policy-change reason (VAL-003).",
      );
    }
    return prisma.stockValuationPolicy.upsert({
      where: { tenantId_companyUuid: { tenantId, companyUuid } },
      create: { uuid: randomUUID(), tenantId, companyUuid, method, lastChangeReason: changeReason ?? null, policyChangedAt: new Date() },
      update: { method, lastChangeReason: changeReason ?? existing?.lastChangeReason ?? null, policyChangedAt: new Date() },
    });
  }

  async addLayer(
    tenantId: bigint,
    data: { companyUuid: string; productUuid: string; warehouseUuid: string; quantityReceived: string; unitCost: string; referenceUuid?: string | null },
  ) {
    return prisma.stockValuationLayer.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: data.companyUuid,
        productUuid: data.productUuid,
        warehouseUuid: data.warehouseUuid,
        quantityReceived: data.quantityReceived,
        quantityRemaining: data.quantityReceived,
        unitCost: data.unitCost,
        receivedAt: new Date(),
        referenceUuid: data.referenceUuid ?? null,
      },
    });
  }

  async issueValuation(tenantId: bigint, companyUuid: string, productUuid: string, quantityToIssue: number) {
    const policy = await this.getPolicy(tenantId, companyUuid);
    const method = (policy?.method ?? StockValuationMethod.Fifo) as StockValuationMethod;
    const layers = await prisma.stockValuationLayer.findMany({
      where: { tenantId, companyUuid, productUuid, quantityRemaining: { gt: 0 } },
      orderBy: [{ receivedAt: "asc" }, { id: "asc" }],
    });
    const totalAvailable = layers.reduce((s, l) => s + Number(l.quantityRemaining), 0);
    if (quantityToIssue <= 0 || quantityToIssue > totalAvailable) {
      throw new InventoryExtError(422, "INV_EXT_INSUFFICIENT_LAYERS", `Cannot value issue of ${quantityToIssue}; only ${totalAvailable} available.`);
    }

    if (method === StockValuationMethod.WeightedAverage) {
      const totalValue = layers.reduce((s, l) => s + Number(l.quantityRemaining) * Number(l.unitCost), 0);
      const avgUnitCost = totalValue / totalAvailable;
      return {
        method,
        quantityIssued: quantityToIssue.toFixed(6),
        unitCost: avgUnitCost.toFixed(4),
        totalCost: (avgUnitCost * quantityToIssue).toFixed(4),
      };
    }

    // FIFO (VAL-002)
    let remaining = quantityToIssue;
    let totalCost = 0;
    for (const layer of layers) {
      if (remaining <= 0) break;
      const avail = Number(layer.quantityRemaining);
      const take = Math.min(remaining, avail);
      totalCost += take * Number(layer.unitCost);
      remaining -= take;
    }
    return {
      method,
      quantityIssued: quantityToIssue.toFixed(6),
      unitCost: (totalCost / quantityToIssue).toFixed(4),
      totalCost: totalCost.toFixed(4),
    };
  }

  async getValuationSummary(tenantId: bigint, companyUuid: string) {
    const policy = await this.getPolicy(tenantId, companyUuid);
    const layers = await prisma.stockValuationLayer.findMany({
      where: { tenantId, companyUuid, quantityRemaining: { gt: 0 } },
      orderBy: [{ receivedAt: "asc" }],
    });
    const totalQuantity = layers.reduce((s, l) => s + Number(l.quantityRemaining), 0);
    const totalValue = layers.reduce((s, l) => s + Number(l.quantityRemaining) * Number(l.unitCost), 0);
    return {
      companyUuid,
      method: (policy?.method ?? StockValuationMethod.Fifo) as StockValuationMethod,
      lastChangeReason: policy?.lastChangeReason ?? null,
      activeLayerCount: layers.length,
      totalQuantity: totalQuantity.toFixed(6),
      totalValue: totalValue.toFixed(4),
      weightedAverageCost: totalQuantity > 0 ? (totalValue / totalQuantity).toFixed(4) : "0.0000",
      layers: layers.map((l) => ({
        uuid: l.uuid,
        productUuid: l.productUuid,
        warehouseUuid: l.warehouseUuid,
        quantityReceived: l.quantityReceived.toFixed(6),
        quantityRemaining: l.quantityRemaining.toFixed(6),
        unitCost: l.unitCost.toFixed(4),
        receivedAt: l.receivedAt.toISOString(),
      })),
    };
  }
}

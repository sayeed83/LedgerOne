import { Request, Response, Router } from "express";
import { z } from "zod";
import { createAuthorizationPermissionCheckContract } from "../authorization/module.manifest";
import { createPermissionMiddleware } from "../../common/middleware/permission.middleware";
import {
  InventoryExtError,
  SerialNumberStatus,
  StockValuationMethod,
} from "./domain/inventory-ext.types";
import { InventoryExtRepository } from "./repository/inventory-ext.repository";

export const INVENTORY_EXT_PERMISSIONS = {
  serialView: "inventory_ext.serial.view",
  serialManage: "inventory_ext.serial.manage",
  valuationView: "inventory_ext.valuation.view",
  valuationManage: "inventory_ext.valuation.manage",
} as const;

function wrap(handler: (req: Request, res: Response) => Promise<void>) {
  return async (req: Request, res: Response) => {
    try {
      if (!req.user?.userUuid || req.tenantId === undefined) {
        res.status(401).json({ error: { code: "AUTH_UNAUTHORIZED", message: "Authentication required." } });
        return;
      }
      await handler(req, res);
    } catch (e) {
      if (e instanceof InventoryExtError) {
        res.status(e.status).json({ error: { code: e.code, message: e.message } });
        return;
      }
      console.error("Unhandled InventoryExt error:", e);
      res.status(500).json({ error: { code: "INTERNAL_SERVER_ERROR", message: "Unexpected error." } });
    }
  };
}

export function createInventoryExtRouter(
  repo = new InventoryExtRepository(),
  checker = createAuthorizationPermissionCheckContract(),
): Router {
  const r = Router();

  // Ch.41 Serial Numbers
  r.get("/serial-numbers", createPermissionMiddleware(INVENTORY_EXT_PERMISSIONS.serialView, checker), wrap(async (req, res) => {
    const q = z.object({ companyUuid: z.string().uuid(), productUuid: z.string().uuid().optional() }).safeParse(req.query);
    if (!q.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "companyUuid required." } }); return; }
    const items = await repo.listSerialNumbers(req.tenantId!, q.data.companyUuid, q.data.productUuid);
    res.json({ data: items.map((i) => ({ uuid: i.uuid, companyUuid: i.companyUuid, productUuid: i.productUuid, serialNumber: i.serialNumber, status: i.status, warehouseUuid: i.warehouseUuid, customerUuid: i.customerUuid, warrantyExpiryDate: i.warrantyExpiryDate?.toISOString() ?? null, notes: i.notes, movementCount: i.movementLinks.length })) });
  }));
  r.post("/serial-numbers", createPermissionMiddleware(INVENTORY_EXT_PERMISSIONS.serialManage, checker), wrap(async (req, res) => {
    const b = z.object({ companyUuid: z.string().uuid(), productUuid: z.string().uuid(), serialNumber: z.string().trim().min(1).max(100), warehouseUuid: z.string().uuid().nullable().optional(), customerUuid: z.string().uuid().nullable().optional(), warrantyExpiryDate: z.string().datetime().nullable().optional(), notes: z.string().max(255).nullable().optional() }).safeParse(req.body);
    if (!b.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: b.error.issues } }); return; }
    const i = await repo.createSerialNumber(req.tenantId!, { ...b.data, warrantyExpiryDate: b.data.warrantyExpiryDate ? new Date(b.data.warrantyExpiryDate) : null });
    res.status(201).json({ data: { uuid: i.uuid, serialNumber: i.serialNumber, status: i.status } });
  }));
  r.post("/serial-numbers/:serialUuid/transition", createPermissionMiddleware(INVENTORY_EXT_PERMISSIONS.serialManage, checker), wrap(async (req, res) => {
    const b = z.object({ status: z.nativeEnum(SerialNumberStatus), warehouseUuid: z.string().uuid().nullable().optional(), customerUuid: z.string().uuid().nullable().optional(), stockMovementUuid: z.string().uuid().nullable().optional(), notes: z.string().max(255).nullable().optional() }).safeParse(req.body);
    if (!b.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: b.error.issues } }); return; }
    const i = await repo.updateSerialStatus(req.tenantId!, req.params.serialUuid!, b.data);
    res.json({ data: { uuid: i.uuid, status: i.status, movementCount: i.movementLinks.length } });
  }));

  // Ch.43 Stock Valuation
  r.get("/valuations", createPermissionMiddleware(INVENTORY_EXT_PERMISSIONS.valuationView, checker), wrap(async (req, res) => {
    const q = z.object({ companyUuid: z.string().uuid() }).safeParse(req.query);
    if (!q.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "companyUuid required." } }); return; }
    res.json({ data: await repo.getValuationSummary(req.tenantId!, q.data.companyUuid) });
  }));
  r.put("/valuations/policy", createPermissionMiddleware(INVENTORY_EXT_PERMISSIONS.valuationManage, checker), wrap(async (req, res) => {
    const b = z.object({ companyUuid: z.string().uuid(), method: z.nativeEnum(StockValuationMethod), changeReason: z.string().max(255).nullable().optional() }).safeParse(req.body);
    if (!b.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: b.error.issues } }); return; }
    const p = await repo.upsertPolicy(req.tenantId!, b.data.companyUuid, b.data.method, b.data.changeReason);
    res.json({ data: { uuid: p.uuid, method: p.method, lastChangeReason: p.lastChangeReason } });
  }));
  r.post("/valuations/layers", createPermissionMiddleware(INVENTORY_EXT_PERMISSIONS.valuationManage, checker), wrap(async (req, res) => {
    const b = z.object({ companyUuid: z.string().uuid(), productUuid: z.string().uuid(), warehouseUuid: z.string().uuid(), quantityReceived: z.string().regex(/^\d+(\.\d{1,6})?$/), unitCost: z.string().regex(/^\d+(\.\d{1,4})?$/), referenceUuid: z.string().uuid().nullable().optional() }).safeParse(req.body);
    if (!b.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: b.error.issues } }); return; }
    const l = await repo.addLayer(req.tenantId!, b.data);
    res.status(201).json({ data: { uuid: l.uuid, quantityRemaining: l.quantityRemaining.toFixed(6), unitCost: l.unitCost.toFixed(4) } });
  }));
  r.post("/valuations/simulate-issue", createPermissionMiddleware(INVENTORY_EXT_PERMISSIONS.valuationView, checker), wrap(async (req, res) => {
    const b = z.object({ companyUuid: z.string().uuid(), productUuid: z.string().uuid(), quantity: z.coerce.number().positive() }).safeParse(req.body);
    if (!b.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: b.error.issues } }); return; }
    res.json({ data: await repo.issueValuation(req.tenantId!, b.data.companyUuid, b.data.productUuid, b.data.quantity) });
  }));

  return r;
}

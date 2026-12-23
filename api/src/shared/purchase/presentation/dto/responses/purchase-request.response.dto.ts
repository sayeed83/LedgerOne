import { z } from "zod";
import { PurchaseRequestStatus } from "../../../business/purchase-types";

export const purchaseRequestLineResponseSchema = z.object({
  uuid: z.string().uuid(),
  productUuid: z.string().uuid().nullable(),
  description: z.string().nullable(),
  quantity: z.string(),
  estimatedUnitPrice: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const purchaseRequestResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  departmentUuid: z.string().uuid().nullable(),
  requesterUserUuid: z.string().uuid(),
  approverUserUuid: z.string().uuid().nullable(),
  requestNumber: z.string(),
  requestDate: z.string(),
  neededByDate: z.string().nullable(),
  status: z.nativeEnum(PurchaseRequestStatus),
  justification: z.string().nullable(),
  rejectionReason: z.string().nullable(),
  submittedAt: z.date().nullable(),
  decidedAt: z.date().nullable(),
  lines: z.array(purchaseRequestLineResponseSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type PurchaseRequestResponse = z.infer<typeof purchaseRequestResponseSchema>;

interface LineLike {
  uuid: string;
  productUuid: string | null;
  description: string | null;
  quantity: string;
  estimatedUnitPrice: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface RequestLike {
  uuid: string;
  companyUuid: string;
  departmentUuid: string | null;
  requesterUserUuid: string;
  approverUserUuid: string | null;
  requestNumber: string;
  requestDate: Date;
  neededByDate: Date | null;
  status: PurchaseRequestStatus;
  justification: string | null;
  rejectionReason: string | null;
  submittedAt: Date | null;
  decidedAt: Date | null;
  lines: LineLike[];
  createdAt: Date;
  updatedAt: Date;
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

export function toPurchaseRequestResponse(pr: RequestLike): PurchaseRequestResponse {
  return {
    uuid: pr.uuid,
    companyUuid: pr.companyUuid,
    departmentUuid: pr.departmentUuid,
    requesterUserUuid: pr.requesterUserUuid,
    approverUserUuid: pr.approverUserUuid,
    requestNumber: pr.requestNumber,
    requestDate: isoDate(pr.requestDate),
    neededByDate: pr.neededByDate ? isoDate(pr.neededByDate) : null,
    status: pr.status,
    justification: pr.justification,
    rejectionReason: pr.rejectionReason,
    submittedAt: pr.submittedAt,
    decidedAt: pr.decidedAt,
    lines: pr.lines.map((l) => ({
      uuid: l.uuid,
      productUuid: l.productUuid,
      description: l.description,
      quantity: l.quantity,
      estimatedUnitPrice: l.estimatedUnitPrice,
      createdAt: l.createdAt,
      updatedAt: l.updatedAt,
    })),
    createdAt: pr.createdAt,
    updatedAt: pr.updatedAt,
  };
}

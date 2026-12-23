import { Request, Response } from "express";
import { getGstSummary } from "../../../business/get-gst-summary.service";
import { AccountingDependencies } from "../../../business/accounting.composition";
import { gstSummaryQuerySchema } from "../../dto/requests/gst-summary-query.dto";
import { tenantIdHeaderSchema } from "../../dto/requests/tenant-id-header.schema";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** `GET /api/v1/accounting/reports/gst-summary` — GST Period Tax Summary (Ch.66, GST-003, ADR-029). */
export function getGstSummaryController(deps: AccountingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const header = tenantIdHeaderSchema.safeParse(req.headers);
    if (!header.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", header.error.issues);
      return;
    }

    const query = gstSummaryQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const summary = await getGstSummary(
      {
        tenantId: header.data["x-tenant-id"],
        ...query.data,
      },
      deps,
    );

    sendData(res, 200, {
      ...summary,
      periodStartDate: isoDate(summary.periodStartDate),
      periodEndDate: isoDate(summary.periodEndDate),
    });
  });
}

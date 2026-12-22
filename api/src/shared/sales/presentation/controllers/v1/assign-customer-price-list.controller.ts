import { Request, Response } from "express";
import { assignCustomerPriceList } from "../../../business/assign-customer-price-list.service";
import { SalesDependencies } from "../../../business/sales.composition";
import { customerUuidParamSchema } from "../../dto/requests/customer-uuid.schema";
import { assignCustomerPriceListRequestSchema } from "../../dto/requests/assign-customer-price-list.dto";
import { toCustomerResponse } from "../../dto/responses/customer.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

/** `PUT /api/v1/customers/:customerUuid/price-list` — assigns or clears (`null`) a Customer's Price List (00_BUSINESS_RULES.md Ch.46.7 PRC-004/PRC-005). */
export function assignCustomerPriceListController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) {
      return;
    }

    const params = customerUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = assignCustomerPriceListRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const customer = await assignCustomerPriceList(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        customerUuid: params.data.customerUuid,
        priceListUuid: body.data.priceListUuid,
      },
      deps,
    );

    sendData(res, 200, toCustomerResponse(customer));
  });
}

import { Request, Response } from "express";
import {
  createBankAccount,
  deactivateBankAccount,
  getBankAccount,
  listBankAccountsByCompany,
  updateBankAccount,
} from "../../../business/bank-account.service";
import { BankingDependencies } from "../../../business/banking.composition";
import {
  bankAccountUuidParamSchema,
  createBankAccountRequestSchema,
  listBankAccountsQuerySchema,
  updateBankAccountRequestSchema,
} from "../../dto/requests/bank-account.dto";
import { toBankAccountResponse } from "../../dto/responses/bank-account.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createBankAccountController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createBankAccountRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const bankAccount = await createBankAccount(
      { tenantId: context.tenantId, userUuid: context.userUuid, ...body.data },
      deps,
    );
    sendData(res, 201, toBankAccountResponse(bankAccount));
  });
}

export function getBankAccountController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = bankAccountUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const bankAccount = await getBankAccount(
      { tenantId: context.tenantId, userUuid: context.userUuid, bankAccountUuid: params.data.bankAccountUuid },
      deps,
    );
    sendData(res, 200, toBankAccountResponse(bankAccount));
  });
}

export function listBankAccountsController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listBankAccountsQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const bankAccounts = await listBankAccountsByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        status: query.data.status,
      },
      deps,
    );
    sendData(res, 200, bankAccounts.map(toBankAccountResponse));
  });
}

export function updateBankAccountController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = bankAccountUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = updateBankAccountRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const bankAccount = await updateBankAccount(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        bankAccountUuid: params.data.bankAccountUuid,
        ...body.data,
      },
      deps,
    );
    sendData(res, 200, toBankAccountResponse(bankAccount));
  });
}

export function deactivateBankAccountController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = bankAccountUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const bankAccount = await deactivateBankAccount(
      { tenantId: context.tenantId, userUuid: context.userUuid, bankAccountUuid: params.data.bankAccountUuid },
      deps,
    );
    sendData(res, 200, toBankAccountResponse(bankAccount));
  });
}

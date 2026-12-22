// Extracts the server-derived caller identity populated by
// `jwt-auth.middleware.ts` and `current-tenant.middleware.ts`
// (09_SECURITY_GUIDELINES.md MTS-001, ADR-008 §6). Price List endpoints never
// read `tenantId` or `userUuid` from headers, body, query, or path params.
import { Request, Response } from "express";
import { sendError } from "./response-envelope";

export interface AuthenticatedContext {
  tenantId: bigint;
  userUuid: string;
}

export function getAuthenticatedContext(req: Request, res: Response): AuthenticatedContext | null {
  if (!req.user || req.tenantId === undefined) {
    sendError(
      res,
      500,
      "PERMISSION_CONTEXT_MISCONFIGURED",
      "Price List routes require jwt-auth.middleware.ts and current-tenant.middleware.ts to run first.",
    );
    return null;
  }

  return {
    tenantId: req.tenantId,
    userUuid: req.user.userUuid,
  };
}

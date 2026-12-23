import { Request, Response } from "express";
import { sendError } from "./response-envelope";

export interface AuthenticatedContext {
  tenantId: bigint;
  userUuid: string;
}

export function getAuthenticatedContext(req: Request, res: Response): AuthenticatedContext | null {
  if (!req.user?.userUuid || req.tenantId === undefined) {
    sendError(res, 401, "AUTH_UNAUTHORIZED", "Authentication required.");
    return null;
  }
  return { tenantId: req.tenantId, userUuid: req.user.userUuid };
}

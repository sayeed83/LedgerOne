import { Request, Response } from "express";
import { DomainError } from "../../business/reporting-errors";
import { mapDomainErrorToHttp } from "./domain-error-http-mapping";
import { sendError } from "./response-envelope";

export function handleDomainErrors(handler: (req: Request, res: Response) => Promise<void>) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      await handler(req, res);
    } catch (error) {
      if (error instanceof DomainError) {
        const mapping = mapDomainErrorToHttp(error);
        sendError(res, mapping.status, mapping.code, error.message);
        return;
      }
      console.error("Unhandled error in Reporting controller:", error);
      sendError(res, 500, "INTERNAL_SERVER_ERROR", "An unexpected error occurred.");
    }
  };
}

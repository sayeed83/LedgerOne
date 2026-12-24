import { Router } from "express";
import { createPermissionMiddleware } from "../../common/middleware/permission.middleware";
import { PLATFORM_PERMISSIONS } from "./business/platform.service";
import {
  PlatformDependencies,
  createPlatformDependencies,
} from "./business/platform.composition";
import {
  authorizeApiIntegrationController,
  createApiIntegrationController,
  createAttachmentController,
  deleteAttachmentController,
  executeExportController,
  getImportJobController,
  listApiIntegrationsController,
  listAttachmentsController,
  listExportLogsController,
  listImportJobsController,
  revokeApiIntegrationController,
  runImportJobController,
} from "./presentation/controllers/v1/platform.controller";

export function createAttachmentRouter(deps: PlatformDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;
  router.get("/", createPermissionMiddleware(PLATFORM_PERMISSIONS.attachmentView, checker), listAttachmentsController(deps));
  router.post("/", createPermissionMiddleware(PLATFORM_PERMISSIONS.attachmentCreate, checker), createAttachmentController(deps));
  router.delete("/:attachmentUuid", createPermissionMiddleware(PLATFORM_PERMISSIONS.attachmentDelete, checker), deleteAttachmentController(deps));
  return router;
}

export function createDefaultAttachmentRouter(): Router {
  return createAttachmentRouter(createPlatformDependencies());
}

export function createImportRouter(deps: PlatformDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;
  router.get("/", createPermissionMiddleware(PLATFORM_PERMISSIONS.importView, checker), listImportJobsController(deps));
  router.get("/:importJobUuid", createPermissionMiddleware(PLATFORM_PERMISSIONS.importView, checker), getImportJobController(deps));
  router.post("/", createPermissionMiddleware(PLATFORM_PERMISSIONS.importExecute, checker), runImportJobController(deps));
  return router;
}

export function createDefaultImportRouter(): Router {
  return createImportRouter(createPlatformDependencies());
}

export function createExportRouter(deps: PlatformDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;
  router.get("/", createPermissionMiddleware(PLATFORM_PERMISSIONS.exportView, checker), listExportLogsController(deps));
  router.post("/", createPermissionMiddleware(PLATFORM_PERMISSIONS.exportExecute, checker), executeExportController(deps));
  return router;
}

export function createDefaultExportRouter(): Router {
  return createExportRouter(createPlatformDependencies());
}

export function createApiIntegrationRouter(deps: PlatformDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;
  router.get("/", createPermissionMiddleware(PLATFORM_PERMISSIONS.integrationView, checker), listApiIntegrationsController(deps));
  router.post("/", createPermissionMiddleware(PLATFORM_PERMISSIONS.integrationCreate, checker), createApiIntegrationController(deps));
  router.post("/:integrationUuid/authorize", createPermissionMiddleware(PLATFORM_PERMISSIONS.integrationAuthorize, checker), authorizeApiIntegrationController(deps));
  router.post("/:integrationUuid/revoke", createPermissionMiddleware(PLATFORM_PERMISSIONS.integrationRevoke, checker), revokeApiIntegrationController(deps));
  return router;
}

export function createDefaultApiIntegrationRouter(): Router {
  return createApiIntegrationRouter(createPlatformDependencies());
}

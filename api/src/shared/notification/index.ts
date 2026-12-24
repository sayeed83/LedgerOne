import { Router } from "express";
import { createPermissionMiddleware } from "../../common/middleware/permission.middleware";
import { NOTIFICATION_PERMISSIONS } from "./business/notification.service";
import {
  NotificationDependencies,
  createNotificationDependencies,
} from "./business/notification.composition";
import {
  listNotificationPreferencesController,
  listNotificationsController,
  markNotificationReadController,
  sendNotificationController,
  updateNotificationPreferenceController,
} from "./presentation/controllers/v1/notification.controller";

/** Resource-named router for Notifications (Ch.86, ADR-041 — mounted at `/api/v1/notifications`). Static `/preferences` precedes `/:notificationUuid`. */
export function createNotificationRouter(deps: NotificationDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/preferences", createPermissionMiddleware(NOTIFICATION_PERMISSIONS.view, checker), listNotificationPreferencesController(deps));
  router.put("/preferences", createPermissionMiddleware(NOTIFICATION_PERMISSIONS.managePreference, checker), updateNotificationPreferenceController(deps));
  router.get("/", createPermissionMiddleware(NOTIFICATION_PERMISSIONS.view, checker), listNotificationsController(deps));
  router.post("/", createPermissionMiddleware(NOTIFICATION_PERMISSIONS.send, checker), sendNotificationController(deps));
  router.post("/:notificationUuid/read", createPermissionMiddleware(NOTIFICATION_PERMISSIONS.view, checker), markNotificationReadController(deps));

  return router;
}

export function createDefaultNotificationRouter(): Router {
  return createNotificationRouter(createNotificationDependencies());
}

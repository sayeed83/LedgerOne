import { Request, Response } from "express";
import { z } from "zod";
import { NotificationDependencies } from "../../../business/notification.composition";
import {
  listNotificationPreferences,
  listNotifications,
  markNotificationRead,
  sendNotification,
  updateNotificationPreference,
} from "../../../business/notification.service";
import {
  NotificationChannel,
  NotificationSeverity,
  NotificationStatus,
} from "../../../domain/enums/notification.enums";
import {
  DomainError,
  NotificationNotFoundError,
  NotificationValidationError,
  PermissionDeniedError,
} from "../../../domain/errors/notification.errors";
import {
  Notification,
  NotificationPreference,
} from "../../../domain/entities/notification.entities";

const listQuerySchema = z.object({
  recipientUserUuid: z.string().uuid().optional(),
  status: z.nativeEnum(NotificationStatus).optional(),
});

const sendSchema = z.object({
  companyUuid: z.string().uuid().nullable().optional(),
  recipientUserUuid: z.string().uuid(),
  eventType: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(160),
  message: z.string().trim().min(1).max(500),
  channel: z.nativeEnum(NotificationChannel).optional(),
  severity: z.nativeEnum(NotificationSeverity).optional(),
  referenceType: z.string().trim().max(80).nullable().optional(),
  referenceUuid: z.string().uuid().nullable().optional(),
});

const uuidParamSchema = z.object({
  notificationUuid: z.string().uuid(),
});

const prefSchema = z.object({
  channel: z.nativeEnum(NotificationChannel),
  isEnabled: z.boolean(),
  digestEnabled: z.boolean(),
});

function toResponse(n: Notification) {
  return {
    uuid: n.uuid,
    companyUuid: n.companyUuid,
    recipientUserUuid: n.recipientUserUuid,
    eventType: n.eventType,
    title: n.title,
    message: n.message,
    channel: n.channel,
    severity: n.severity,
    status: n.status,
    referenceType: n.referenceType,
    referenceUuid: n.referenceUuid,
    sentAt: n.sentAt ? n.sentAt.toISOString() : null,
    readAt: n.readAt ? n.readAt.toISOString() : null,
    failureReason: n.failureReason,
    createdAt: n.createdAt.toISOString(),
  };
}

function toPrefResponse(p: NotificationPreference) {
  return {
    uuid: p.uuid,
    userUuid: p.userUuid,
    channel: p.channel,
    isEnabled: p.isEnabled,
    digestEnabled: p.digestEnabled,
    updatedAt: p.updatedAt.toISOString(),
  };
}

function handleError(res: Response, error: unknown): void {
  if (error instanceof DomainError) {
    if (error instanceof PermissionDeniedError) {
      res.status(403).json({ error: { code: "NOTIFICATION_PERMISSION_DENIED", message: error.message } });
      return;
    }
    if (error instanceof NotificationNotFoundError) {
      res.status(404).json({ error: { code: "NOTIFICATION_NOT_FOUND", message: error.message } });
      return;
    }
    if (error instanceof NotificationValidationError) {
      res.status(422).json({ error: { code: "NOTIFICATION_VALIDATION_ERROR", message: error.message } });
      return;
    }
  }
  console.error("Unhandled error in Notification controller:", error);
  res.status(500).json({ error: { code: "INTERNAL_SERVER_ERROR", message: "An unexpected error occurred." } });
}

export function listNotificationsController(deps: NotificationDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.user?.userUuid || req.tenantId === undefined) {
        res.status(401).json({ error: { code: "AUTH_UNAUTHORIZED", message: "Authentication required." } });
        return;
      }
      const query = listQuerySchema.safeParse(req.query);
      if (!query.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid query.", details: query.error.issues } });
        return;
      }
      const items = await listNotifications(
        { tenantId: req.tenantId, userUuid: req.user.userUuid, ...query.data },
        deps,
      );
      res.status(200).json({ data: items.map(toResponse) });
    } catch (error) {
      handleError(res, error);
    }
  };
}

export function sendNotificationController(deps: NotificationDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.user?.userUuid || req.tenantId === undefined) {
        res.status(401).json({ error: { code: "AUTH_UNAUTHORIZED", message: "Authentication required." } });
        return;
      }
      const body = sendSchema.safeParse(req.body);
      if (!body.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: body.error.issues } });
        return;
      }
      const created = await sendNotification(
        { tenantId: req.tenantId, userUuid: req.user.userUuid, ...body.data },
        deps,
      );
      res.status(201).json({ data: toResponse(created) });
    } catch (error) {
      handleError(res, error);
    }
  };
}

export function markNotificationReadController(deps: NotificationDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.user?.userUuid || req.tenantId === undefined) {
        res.status(401).json({ error: { code: "AUTH_UNAUTHORIZED", message: "Authentication required." } });
        return;
      }
      const params = uuidParamSchema.safeParse(req.params);
      if (!params.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid notificationUuid.", details: params.error.issues } });
        return;
      }
      const updated = await markNotificationRead(
        { tenantId: req.tenantId, userUuid: req.user.userUuid, notificationUuid: params.data.notificationUuid },
        deps,
      );
      res.status(200).json({ data: toResponse(updated) });
    } catch (error) {
      handleError(res, error);
    }
  };
}

export function listNotificationPreferencesController(deps: NotificationDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.user?.userUuid || req.tenantId === undefined) {
        res.status(401).json({ error: { code: "AUTH_UNAUTHORIZED", message: "Authentication required." } });
        return;
      }
      const prefs = await listNotificationPreferences(
        { tenantId: req.tenantId, userUuid: req.user.userUuid },
        deps,
      );
      res.status(200).json({ data: prefs.map(toPrefResponse) });
    } catch (error) {
      handleError(res, error);
    }
  };
}

export function updateNotificationPreferenceController(deps: NotificationDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.user?.userUuid || req.tenantId === undefined) {
        res.status(401).json({ error: { code: "AUTH_UNAUTHORIZED", message: "Authentication required." } });
        return;
      }
      const body = prefSchema.safeParse(req.body);
      if (!body.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: body.error.issues } });
        return;
      }
      const updated = await updateNotificationPreference(
        { tenantId: req.tenantId, userUuid: req.user.userUuid, ...body.data },
        deps,
      );
      res.status(200).json({ data: toPrefResponse(updated) });
    } catch (error) {
      handleError(res, error);
    }
  };
}

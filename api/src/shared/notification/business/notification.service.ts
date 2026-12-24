import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import {
  Notification,
  NotificationPreference,
} from "../domain/entities/notification.entities";
import {
  NotificationChannel,
  NotificationSeverity,
  NotificationStatus,
} from "../domain/enums/notification.enums";
import {
  NotificationNotFoundError,
  NotificationValidationError,
  PermissionDeniedError,
} from "../domain/errors/notification.errors";
import { INotificationRepository } from "../domain/interfaces/notification-repository.interface";

export const NOTIFICATION_PERMISSIONS = {
  view: "notification.notification.view",
  send: "notification.notification.send",
  managePreference: "notification.preference.manage",
} as const;

export type NotificationPermissionKey =
  (typeof NOTIFICATION_PERMISSIONS)[keyof typeof NOTIFICATION_PERMISSIONS];

export interface NotificationServiceDeps {
  repository: INotificationRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

async function requirePermission(
  checker: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: NotificationPermissionKey,
): Promise<void> {
  const allowed = await checker.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) throw new PermissionDeniedError(userUuid, permissionKey);
}

/**
 * Strips raw financial amounts from SMS payloads per Ch.86.18.
 */
function sanitizeMessageForChannel(message: string, channel: NotificationChannel): string {
  if (channel !== NotificationChannel.Sms) {
    return message;
  }
  return message.replace(/[\$€£₹]\s?\d[\d,.]*/g, "[amount redacted]");
}

export async function listNotifications(
  input: {
    tenantId: bigint;
    userUuid: string;
    recipientUserUuid?: string;
    status?: NotificationStatus;
  },
  deps: NotificationServiceDeps,
): Promise<Notification[]> {
  await requirePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    NOTIFICATION_PERMISSIONS.view,
  );
  return deps.repository.listByRecipient(
    input.tenantId,
    input.recipientUserUuid ?? input.userUuid,
    input.status,
  );
}

export async function sendNotification(
  input: {
    tenantId: bigint;
    userUuid: string;
    companyUuid?: string | null;
    recipientUserUuid: string;
    eventType: string;
    title: string;
    message: string;
    channel?: NotificationChannel;
    severity?: NotificationSeverity;
    referenceType?: string | null;
    referenceUuid?: string | null;
  },
  deps: NotificationServiceDeps,
): Promise<Notification> {
  await requirePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    NOTIFICATION_PERMISSIONS.send,
  );
  const title = input.title.trim();
  const message = input.message.trim();
  const eventType = input.eventType.trim();
  if (!title || !message || !eventType) {
    throw new NotificationValidationError("eventType, title, and message are required.");
  }

  const channel = input.channel ?? NotificationChannel.InApp;
  const severity = input.severity ?? NotificationSeverity.Info;
  const sanitized = sanitizeMessageForChannel(message, channel);

  // Urgent notifications bypass digest batching (Ch.86.12).
  const status = NotificationStatus.Sent;
  return deps.repository.create(input.tenantId, {
    companyUuid: input.companyUuid ?? null,
    recipientUserUuid: input.recipientUserUuid,
    eventType,
    title,
    message: sanitized,
    channel,
    severity,
    status,
    referenceType: input.referenceType ?? null,
    referenceUuid: input.referenceUuid ?? null,
    sentAt: new Date(),
  });
}

export async function markNotificationRead(
  input: { tenantId: bigint; userUuid: string; notificationUuid: string },
  deps: NotificationServiceDeps,
): Promise<Notification> {
  await requirePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    NOTIFICATION_PERMISSIONS.view,
  );
  const existing = await deps.repository.findByUuid(input.tenantId, input.notificationUuid);
  if (!existing) throw new NotificationNotFoundError(input.notificationUuid);
  if (existing.status === NotificationStatus.Read) return existing;
  return deps.repository.markRead(input.tenantId, input.notificationUuid, new Date());
}

export async function listNotificationPreferences(
  input: { tenantId: bigint; userUuid: string },
  deps: NotificationServiceDeps,
): Promise<NotificationPreference[]> {
  await requirePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    NOTIFICATION_PERMISSIONS.view,
  );
  const saved = await deps.repository.listPreferences(input.tenantId, input.userUuid);
  const byChannel = new Map(saved.map((p) => [p.channel, p]));
  const now = new Date();
  return Object.values(NotificationChannel).map(
    (channel) =>
      byChannel.get(channel) ??
      new NotificationPreference(
        0n,
        `default-${channel.toLowerCase()}`,
        input.tenantId,
        input.userUuid,
        channel,
        channel === NotificationChannel.InApp,
        false,
        now,
        now,
      ),
  );
}

export async function updateNotificationPreference(
  input: {
    tenantId: bigint;
    userUuid: string;
    channel: NotificationChannel;
    isEnabled: boolean;
    digestEnabled: boolean;
  },
  deps: NotificationServiceDeps,
): Promise<NotificationPreference> {
  await requirePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    NOTIFICATION_PERMISSIONS.managePreference,
  );
  return deps.repository.upsertPreference(input.tenantId, {
    userUuid: input.userUuid,
    channel: input.channel,
    isEnabled: input.isEnabled,
    digestEnabled: input.digestEnabled,
  });
}

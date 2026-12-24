import { randomUUID } from "crypto";
import { prisma } from "../../../database/client";
import type {
  Notification as PrismaNotification,
  NotificationPreference as PrismaPreference,
} from "../../../database/generated/client";
import {
  CreateNotificationProps,
  Notification,
  NotificationPreference,
  UpsertNotificationPreferenceProps,
} from "../domain/entities/notification.entities";
import {
  NotificationChannel,
  NotificationSeverity,
  NotificationStatus,
} from "../domain/enums/notification.enums";
import { INotificationRepository } from "../domain/interfaces/notification-repository.interface";

function mapNotification(row: PrismaNotification): Notification {
  return new Notification(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.recipientUserUuid,
    row.eventType,
    row.title,
    row.message,
    row.channel as NotificationChannel,
    row.severity as NotificationSeverity,
    row.status as NotificationStatus,
    row.referenceType,
    row.referenceUuid,
    row.sentAt,
    row.readAt,
    row.failureReason,
    row.createdAt,
    row.updatedAt,
  );
}

function mapPreference(row: PrismaPreference): NotificationPreference {
  return new NotificationPreference(
    row.id,
    row.uuid,
    row.tenantId,
    row.userUuid,
    row.channel as NotificationChannel,
    row.isEnabled,
    row.digestEnabled,
    row.createdAt,
    row.updatedAt,
  );
}

export class PrismaNotificationRepository implements INotificationRepository {
  async create(tenantId: bigint, props: CreateNotificationProps): Promise<Notification> {
    const row = await prisma.notification.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid ?? null,
        recipientUserUuid: props.recipientUserUuid,
        eventType: props.eventType,
        title: props.title,
        message: props.message,
        channel: props.channel,
        severity: props.severity,
        status: props.status,
        referenceType: props.referenceType ?? null,
        referenceUuid: props.referenceUuid ?? null,
        sentAt: props.sentAt ?? null,
        failureReason: props.failureReason ?? null,
      },
    });
    return mapNotification(row);
  }

  async findByUuid(tenantId: bigint, uuid: string): Promise<Notification | null> {
    const row = await prisma.notification.findFirst({ where: { tenantId, uuid } });
    return row ? mapNotification(row) : null;
  }

  async markRead(tenantId: bigint, uuid: string, readAt: Date): Promise<Notification> {
    const existing = await prisma.notification.findFirst({ where: { tenantId, uuid } });
    if (!existing) throw new Error(`Notification '${uuid}' not found.`);
    const row = await prisma.notification.update({
      where: { id: existing.id },
      data: { status: NotificationStatus.Read, readAt },
    });
    return mapNotification(row);
  }

  async listByRecipient(
    tenantId: bigint,
    recipientUserUuid: string,
    status?: NotificationStatus,
  ): Promise<Notification[]> {
    const rows = await prisma.notification.findMany({
      where: {
        tenantId,
        recipientUserUuid,
        ...(status ? { status } : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 100,
    });
    return rows.map(mapNotification);
  }

  async listPreferences(tenantId: bigint, userUuid: string): Promise<NotificationPreference[]> {
    const rows = await prisma.notificationPreference.findMany({
      where: { tenantId, userUuid },
      orderBy: { channel: "asc" },
    });
    return rows.map(mapPreference);
  }

  async upsertPreference(
    tenantId: bigint,
    props: UpsertNotificationPreferenceProps,
  ): Promise<NotificationPreference> {
    const row = await prisma.notificationPreference.upsert({
      where: {
        tenantId_userUuid_channel: {
          tenantId,
          userUuid: props.userUuid,
          channel: props.channel,
        },
      },
      create: {
        uuid: randomUUID(),
        tenantId,
        userUuid: props.userUuid,
        channel: props.channel,
        isEnabled: props.isEnabled,
        digestEnabled: props.digestEnabled,
      },
      update: {
        isEnabled: props.isEnabled,
        digestEnabled: props.digestEnabled,
      },
    });
    return mapPreference(row);
  }
}

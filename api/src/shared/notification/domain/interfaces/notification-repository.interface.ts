import {
  CreateNotificationProps,
  Notification,
  NotificationPreference,
  UpsertNotificationPreferenceProps,
} from "../entities/notification.entities";
import { NotificationStatus } from "../enums/notification.enums";

export interface INotificationRepository {
  create(tenantId: bigint, props: CreateNotificationProps): Promise<Notification>;
  findByUuid(tenantId: bigint, uuid: string): Promise<Notification | null>;
  markRead(tenantId: bigint, uuid: string, readAt: Date): Promise<Notification>;
  listByRecipient(
    tenantId: bigint,
    recipientUserUuid: string,
    status?: NotificationStatus,
  ): Promise<Notification[]>;
  listPreferences(tenantId: bigint, userUuid: string): Promise<NotificationPreference[]>;
  upsertPreference(
    tenantId: bigint,
    props: UpsertNotificationPreferenceProps,
  ): Promise<NotificationPreference>;
}

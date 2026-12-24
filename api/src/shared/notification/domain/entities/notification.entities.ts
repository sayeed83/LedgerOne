import {
  NotificationChannel,
  NotificationSeverity,
  NotificationStatus,
} from "../enums/notification.enums";

export class NotificationPreference {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly userUuid: string,
    public readonly channel: NotificationChannel,
    public readonly isEnabled: boolean,
    public readonly digestEnabled: boolean,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}
}

export class Notification {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string | null,
    public readonly recipientUserUuid: string,
    public readonly eventType: string,
    public readonly title: string,
    public readonly message: string,
    public readonly channel: NotificationChannel,
    public readonly severity: NotificationSeverity,
    public readonly status: NotificationStatus,
    public readonly referenceType: string | null,
    public readonly referenceUuid: string | null,
    public readonly sentAt: Date | null,
    public readonly readAt: Date | null,
    public readonly failureReason: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}
}

export interface CreateNotificationProps {
  companyUuid?: string | null;
  recipientUserUuid: string;
  eventType: string;
  title: string;
  message: string;
  channel: NotificationChannel;
  severity: NotificationSeverity;
  status: NotificationStatus;
  referenceType?: string | null;
  referenceUuid?: string | null;
  sentAt?: Date | null;
  failureReason?: string | null;
}

export interface UpsertNotificationPreferenceProps {
  userUuid: string;
  channel: NotificationChannel;
  isEnabled: boolean;
  digestEnabled: boolean;
}

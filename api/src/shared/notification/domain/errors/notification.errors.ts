export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class PermissionDeniedError extends DomainError {
  constructor(userUuid: string, permissionKey: string) {
    super(`User '${userUuid}' lacks required permission '${permissionKey}'.`);
  }
}

export class NotificationNotFoundError extends DomainError {
  constructor(notificationUuid: string) {
    super(`Notification '${notificationUuid}' was not found.`);
  }
}

export class NotificationValidationError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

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

export class PlatformNotFoundError extends DomainError {
  constructor(resource: string, uuid: string) {
    super(`${resource} '${uuid}' was not found.`);
  }
}

export class PlatformConflictError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class PlatformValidationError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

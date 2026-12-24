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

export class DashboardNotFoundError extends DomainError {
  constructor(dashboardUuid: string) {
    super(`Dashboard '${dashboardUuid}' was not found.`);
  }
}

export class DashboardNameExistsError extends DomainError {
  constructor(companyUuid: string, name: string) {
    super(`Dashboard '${name}' already exists for company '${companyUuid}'.`);
  }
}

export class KpiNotFoundError extends DomainError {
  constructor(kpiUuid: string) {
    super(`KPI '${kpiUuid}' was not found.`);
  }
}

export class KpiCodeExistsError extends DomainError {
  constructor(companyUuid: string, code: string) {
    super(`KPI code '${code}' already exists for company '${companyUuid}'.`);
  }
}

export class ReportingValidationError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

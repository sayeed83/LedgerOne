import {
  DashboardNameExistsError,
  DashboardNotFoundError,
  DomainError,
  KpiCodeExistsError,
  KpiNotFoundError,
  PermissionDeniedError,
  ReportingValidationError,
} from "../../business/reporting-errors";

export interface HttpErrorMapping {
  status: number;
  code: string;
}

export function mapDomainErrorToHttp(error: DomainError): HttpErrorMapping {
  if (error instanceof PermissionDeniedError) {
    return { status: 403, code: "REPORTING_PERMISSION_DENIED" };
  }
  if (error instanceof DashboardNotFoundError) {
    return { status: 404, code: "REPORTING_DASHBOARD_NOT_FOUND" };
  }
  if (error instanceof KpiNotFoundError) {
    return { status: 404, code: "REPORTING_KPI_NOT_FOUND" };
  }
  if (error instanceof DashboardNameExistsError) {
    return { status: 409, code: "REPORTING_DASHBOARD_NAME_EXISTS" };
  }
  if (error instanceof KpiCodeExistsError) {
    return { status: 409, code: "REPORTING_KPI_CODE_EXISTS" };
  }
  if (error instanceof ReportingValidationError) {
    return { status: 422, code: "REPORTING_VALIDATION_ERROR" };
  }
  return { status: 500, code: "INTERNAL_SERVER_ERROR" };
}

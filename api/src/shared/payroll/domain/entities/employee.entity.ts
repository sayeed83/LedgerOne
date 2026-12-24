import { EmployeeStatus } from "../enums/employee-status.enum";

/** Domain entity for a Payroll Employee (00_BUSINESS_RULES.md Ch.75, EMP-001–EMP-004, ADR-036). */
export class Employee {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly departmentUuid: string,
    public readonly userUuid: string | null,
    public readonly employeeCode: string,
    public readonly fullName: string,
    public readonly email: string | null,
    public readonly phone: string | null,
    public readonly designation: string | null,
    public readonly hireDate: Date,
    public readonly status: EmployeeStatus,
    public readonly terminatedAt: Date | null,
    public readonly terminationReason: string | null,
    public readonly currencyUuid: string | null,
    public readonly baseSalary: string | null,
    public readonly allowancesTotal: string,
    public readonly deductionsTotal: string,
    public readonly compensationEffectiveDate: Date | null,
    public readonly notes: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}

  get isCompensationDefined(): boolean {
    return Boolean(this.currencyUuid) && this.baseSalary !== null && Number(this.baseSalary) > 0;
  }
}

export interface CreateEmployeeProps {
  companyUuid: string;
  departmentUuid: string;
  userUuid?: string | null;
  employeeCode: string;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  designation?: string | null;
  hireDate: Date;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdateEmployeeProps {
  departmentUuid?: string;
  userUuid?: string | null;
  fullName?: string;
  email?: string | null;
  phone?: string | null;
  designation?: string | null;
  hireDate?: Date;
  status?: EmployeeStatus;
  terminatedAt?: Date | null;
  terminationReason?: string | null;
  currencyUuid?: string | null;
  baseSalary?: string | null;
  allowancesTotal?: string;
  deductionsTotal?: string;
  compensationEffectiveDate?: Date | null;
  notes?: string | null;
  updatedBy?: bigint | null;
}

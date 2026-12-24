/** Domain entity for an effective-dated Employee Salary Structure (Ch.79, SAL-001–SAL-003, ADR-039). */
export class SalaryStructure {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly employeeId: bigint,
    public readonly currencyUuid: string,
    public readonly baseSalary: string,
    public readonly allowancesTotal: string,
    public readonly incomeTaxRate: string,
    public readonly insuranceRate: string,
    public readonly otherDeductionsTotal: string,
    public readonly effectiveFrom: Date,
    public readonly effectiveTo: Date | null,
    public readonly notes: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
    public readonly employeeUuid?: string,
  ) {}
}

export interface CreateSalaryStructureProps {
  companyUuid: string;
  employeeId: bigint;
  currencyUuid: string;
  baseSalary: string;
  allowancesTotal?: string;
  incomeTaxRate?: string;
  insuranceRate?: string;
  otherDeductionsTotal?: string;
  effectiveFrom: Date;
  effectiveTo?: Date | null;
  notes?: string | null;
  createdBy?: bigint | null;
}

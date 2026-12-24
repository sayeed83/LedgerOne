/** Domain entity for an immutable itemized Payslip (Ch.80, PSL-001–PSL-003, ADR-039). */
export class Payslip {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly payrollRunId: bigint,
    public readonly employeeId: bigint,
    public readonly periodStart: Date,
    public readonly periodEnd: Date,
    public readonly currencyUuid: string,
    public readonly basePay: string,
    public readonly allowancesAmount: string,
    public readonly grossPay: string,
    public readonly incomeTaxAmount: string,
    public readonly insuranceAmount: string,
    public readonly otherDeductionsAmount: string,
    public readonly unpaidLeaveDeduction: string,
    public readonly totalDeductions: string,
    public readonly netPay: string,
    public readonly issuedAt: Date | null,
    public readonly adjustmentOfPayslipUuid: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
    public readonly payrollRunUuid?: string,
    public readonly employeeUuid?: string,
  ) {}
}

export interface CreatePayslipProps {
  companyUuid: string;
  payrollRunId: bigint;
  employeeId: bigint;
  periodStart: Date;
  periodEnd: Date;
  currencyUuid: string;
  basePay: string;
  allowancesAmount: string;
  grossPay: string;
  incomeTaxAmount: string;
  insuranceAmount: string;
  otherDeductionsAmount: string;
  unpaidLeaveDeduction: string;
  totalDeductions: string;
  netPay: string;
  adjustmentOfPayslipUuid?: string | null;
  createdBy?: bigint | null;
}

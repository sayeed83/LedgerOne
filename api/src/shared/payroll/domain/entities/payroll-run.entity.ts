import { PayrollRunStatus } from "../enums/payroll-run-status.enum";

/** Domain entity for a Payroll Run (Ch.78, PAY-101–PAY-104, ADR-039). */
export class PayrollRun {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly runNumber: string,
    public readonly currencyUuid: string,
    public readonly periodStart: Date,
    public readonly periodEnd: Date,
    public readonly postingDate: Date,
    public readonly isOffCycle: boolean,
    public readonly status: PayrollRunStatus,
    public readonly totalGrossPay: string,
    public readonly totalDeductions: string,
    public readonly totalNetPay: string,
    public readonly initiatedByUserUuid: string,
    public readonly approvedByUserUuid: string | null,
    public readonly approvedAt: Date | null,
    public readonly journalEntryUuid: string | null,
    public readonly disbursedAt: Date | null,
    public readonly notes: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreatePayrollRunProps {
  companyUuid: string;
  runNumber: string;
  currencyUuid: string;
  periodStart: Date;
  periodEnd: Date;
  postingDate: Date;
  isOffCycle?: boolean;
  initiatedByUserUuid: string;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdatePayrollRunProps {
  status?: PayrollRunStatus;
  totalGrossPay?: string;
  totalDeductions?: string;
  totalNetPay?: string;
  approvedByUserUuid?: string | null;
  approvedAt?: Date | null;
  journalEntryUuid?: string | null;
  disbursedAt?: Date | null;
  updatedBy?: bigint | null;
}

import { randomUUID } from "crypto";
import { prisma, PrismaTransactionClient } from "../../../database/client";
import {
  Attendance as AttendanceModel,
  AttendanceStatus as PrismaAttendanceStatus,
  Employee as EmployeeModel,
  EmployeeStatus as PrismaEmployeeStatus,
  LeaveBalance as LeaveBalanceModel,
  LeaveRequest as LeaveRequestModel,
  LeaveStatus as PrismaLeaveStatus,
  LeaveType as PrismaLeaveType,
  PayrollRun as PayrollRunModel,
  PayrollRunStatus as PrismaPayrollRunStatus,
  Payslip as PayslipModel,
  SalaryStructure as SalaryStructureModel,
} from "../../../database/generated/client";
import { Attendance, CreateAttendanceProps, UpdateAttendanceProps } from "../domain/entities/attendance.entity";
import { CreateEmployeeProps, Employee, UpdateEmployeeProps } from "../domain/entities/employee.entity";
import { LeaveBalance, UpsertLeaveBalanceProps } from "../domain/entities/leave-balance.entity";
import {
  CreateLeaveRequestProps,
  LeaveRequest,
  UpdateLeaveRequestProps,
} from "../domain/entities/leave-request.entity";
import { CreatePayrollRunProps, PayrollRun, UpdatePayrollRunProps } from "../domain/entities/payroll-run.entity";
import { CreatePayslipProps, Payslip } from "../domain/entities/payslip.entity";
import { CreateSalaryStructureProps, SalaryStructure } from "../domain/entities/salary-structure.entity";
import { AttendanceStatus } from "../domain/enums/attendance-status.enum";
import { EmployeeStatus } from "../domain/enums/employee-status.enum";
import { LeaveStatus } from "../domain/enums/leave-status.enum";
import { LeaveType } from "../domain/enums/leave-type.enum";
import { PayrollRunStatus } from "../domain/enums/payroll-run-status.enum";
import {
  AttendanceNotFoundError,
  EmployeeNotFoundError,
  LeaveRequestNotFoundError,
  PayrollRunNotFoundError,
} from "../domain/errors/payroll.errors";
import {
  IPayrollRepository,
  ListAttendanceFilter,
  ListLeaveRequestFilter,
  RepositoryTransaction,
} from "../domain/interfaces/payroll-repository.interface";

function toEmployeeDomain(row: EmployeeModel): Employee {
  return new Employee(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.departmentUuid,
    row.userUuid,
    row.employeeCode,
    row.fullName,
    row.email,
    row.phone,
    row.designation,
    row.hireDate,
    row.status as unknown as EmployeeStatus,
    row.terminatedAt,
    row.terminationReason,
    row.currencyUuid,
    row.baseSalary ? row.baseSalary.toFixed() : null,
    row.allowancesTotal.toFixed(),
    row.deductionsTotal.toFixed(),
    row.compensationEffectiveDate,
    row.notes,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toAttendanceDomain(row: AttendanceModel & { employee?: { uuid: string } }): Attendance {
  return new Attendance(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.employeeId,
    row.attendanceDate,
    row.status as unknown as AttendanceStatus,
    row.clockInAt,
    row.clockOutAt,
    row.regularHours.toFixed(),
    row.overtimeHours.toFixed(),
    row.isLocked,
    row.lockedAt,
    row.notes,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
    row.employee?.uuid,
  );
}

function toLeaveBalanceDomain(row: LeaveBalanceModel & { employee?: { uuid: string } }): LeaveBalance {
  return new LeaveBalance(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.employeeId,
    row.leaveType as unknown as LeaveType,
    row.year,
    row.accruedDays.toFixed(),
    row.usedDays.toFixed(),
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
    row.employee?.uuid,
  );
}

function toLeaveRequestDomain(row: LeaveRequestModel & { employee?: { uuid: string } }): LeaveRequest {
  return new LeaveRequest(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.employeeId,
    row.leaveType as unknown as LeaveType,
    row.isPaid,
    row.startDate,
    row.endDate,
    row.daysRequested.toFixed(),
    row.status as unknown as LeaveStatus,
    row.requestedByUserUuid,
    row.approvedByUserUuid,
    row.approvedAt,
    row.rejectionReason,
    row.reason,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
    row.employee?.uuid,
  );
}

function toSalaryStructureDomain(row: SalaryStructureModel & { employee?: { uuid: string } }): SalaryStructure {
  return new SalaryStructure(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.employeeId,
    row.currencyUuid,
    row.baseSalary.toFixed(),
    row.allowancesTotal.toFixed(),
    row.incomeTaxRate.toFixed(),
    row.insuranceRate.toFixed(),
    row.otherDeductionsTotal.toFixed(),
    row.effectiveFrom,
    row.effectiveTo,
    row.notes,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
    row.employee?.uuid,
  );
}

function toPayrollRunDomain(row: PayrollRunModel): PayrollRun {
  return new PayrollRun(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.runNumber,
    row.currencyUuid,
    row.periodStart,
    row.periodEnd,
    row.postingDate,
    row.isOffCycle,
    row.status as unknown as PayrollRunStatus,
    row.totalGrossPay.toFixed(),
    row.totalDeductions.toFixed(),
    row.totalNetPay.toFixed(),
    row.initiatedByUserUuid,
    row.approvedByUserUuid,
    row.approvedAt,
    row.journalEntryUuid,
    row.disbursedAt,
    row.notes,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toPayslipDomain(
  row: PayslipModel & { payrollRun?: { uuid: string }; employee?: { uuid: string } },
): Payslip {
  return new Payslip(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.payrollRunId,
    row.employeeId,
    row.periodStart,
    row.periodEnd,
    row.currencyUuid,
    row.basePay.toFixed(),
    row.allowancesAmount.toFixed(),
    row.grossPay.toFixed(),
    row.incomeTaxAmount.toFixed(),
    row.insuranceAmount.toFixed(),
    row.otherDeductionsAmount.toFixed(),
    row.unpaidLeaveDeduction.toFixed(),
    row.totalDeductions.toFixed(),
    row.netPay.toFixed(),
    row.issuedAt,
    row.adjustmentOfPayslipUuid,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
    row.payrollRun?.uuid,
    row.employee?.uuid,
  );
}

export class PrismaPayrollRepository implements IPayrollRepository {
  private client(tx?: RepositoryTransaction): PrismaTransactionClient | typeof prisma {
    return (tx as PrismaTransactionClient | undefined) ?? prisma;
  }

  async createEmployee(tenantId: bigint, props: CreateEmployeeProps): Promise<Employee> {
    const row = await prisma.employee.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        departmentUuid: props.departmentUuid,
        userUuid: props.userUuid ?? null,
        employeeCode: props.employeeCode,
        fullName: props.fullName,
        email: props.email ?? null,
        phone: props.phone ?? null,
        designation: props.designation ?? null,
        hireDate: props.hireDate,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
      },
    });
    return toEmployeeDomain(row);
  }

  async updateEmployee(tenantId: bigint, uuid: string, props: UpdateEmployeeProps): Promise<Employee> {
    const { count } = await prisma.employee.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        departmentUuid: props.departmentUuid,
        userUuid: props.userUuid,
        fullName: props.fullName,
        email: props.email,
        phone: props.phone,
        designation: props.designation,
        hireDate: props.hireDate,
        status: props.status as unknown as PrismaEmployeeStatus | undefined,
        terminatedAt: props.terminatedAt,
        terminationReason: props.terminationReason,
        currencyUuid: props.currencyUuid,
        baseSalary: props.baseSalary,
        allowancesTotal: props.allowancesTotal,
        deductionsTotal: props.deductionsTotal,
        compensationEffectiveDate: props.compensationEffectiveDate,
        notes: props.notes,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new EmployeeNotFoundError(uuid);
    }
    const row = await prisma.employee.findFirst({ where: { tenantId, uuid } });
    return toEmployeeDomain(row as EmployeeModel);
  }

  async findEmployeeByUuid(tenantId: bigint, uuid: string): Promise<Employee | null> {
    const row = await prisma.employee.findFirst({ where: { tenantId, uuid, deletedAt: null } });
    return row ? toEmployeeDomain(row) : null;
  }

  async findEmployeeById(tenantId: bigint, id: bigint): Promise<Employee | null> {
    const row = await prisma.employee.findFirst({ where: { tenantId, id, deletedAt: null } });
    return row ? toEmployeeDomain(row) : null;
  }

  async findEmployeeByCode(tenantId: bigint, companyUuid: string, employeeCode: string): Promise<Employee | null> {
    const row = await prisma.employee.findFirst({
      where: { tenantId, companyUuid, employeeCode, deletedAt: null },
    });
    return row ? toEmployeeDomain(row) : null;
  }

  async listEmployeesByCompany(
    tenantId: bigint,
    companyUuid: string,
    status?: EmployeeStatus,
  ): Promise<Employee[]> {
    const rows = await prisma.employee.findMany({
      where: {
        tenantId,
        companyUuid,
        deletedAt: null,
        ...(status ? { status: status as unknown as PrismaEmployeeStatus } : {}),
      },
      orderBy: { fullName: "asc" },
    });
    return rows.map(toEmployeeDomain);
  }

  async createAttendance(
    tenantId: bigint,
    props: CreateAttendanceProps,
    tx?: RepositoryTransaction,
  ): Promise<Attendance> {
    const row = await this.client(tx).attendance.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        employeeId: props.employeeId,
        attendanceDate: props.attendanceDate,
        status: props.status as unknown as PrismaAttendanceStatus,
        clockInAt: props.clockInAt ?? null,
        clockOutAt: props.clockOutAt ?? null,
        regularHours: props.regularHours ?? "0.00",
        overtimeHours: props.overtimeHours ?? "0.00",
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
      },
      include: { employee: { select: { uuid: true } } },
    });
    return toAttendanceDomain(row);
  }

  async updateAttendance(
    tenantId: bigint,
    uuid: string,
    props: UpdateAttendanceProps,
    tx?: RepositoryTransaction,
  ): Promise<Attendance> {
    const client = this.client(tx);
    const { count } = await client.attendance.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        status: props.status as unknown as PrismaAttendanceStatus | undefined,
        clockInAt: props.clockInAt,
        clockOutAt: props.clockOutAt,
        regularHours: props.regularHours,
        overtimeHours: props.overtimeHours,
        isLocked: props.isLocked,
        lockedAt: props.lockedAt,
        notes: props.notes,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new AttendanceNotFoundError(uuid);
    }
    const row = await client.attendance.findFirst({
      where: { tenantId, uuid },
      include: { employee: { select: { uuid: true } } },
    });
    return toAttendanceDomain(row as AttendanceModel & { employee?: { uuid: string } });
  }

  async findAttendanceByUuid(tenantId: bigint, uuid: string): Promise<Attendance | null> {
    const row = await prisma.attendance.findFirst({
      where: { tenantId, uuid, deletedAt: null },
      include: { employee: { select: { uuid: true } } },
    });
    return row ? toAttendanceDomain(row) : null;
  }

  async findAttendanceByEmployeeDate(
    tenantId: bigint,
    employeeId: bigint,
    attendanceDate: Date,
    tx?: RepositoryTransaction,
  ): Promise<Attendance | null> {
    const row = await this.client(tx).attendance.findFirst({
      where: { tenantId, employeeId, attendanceDate, deletedAt: null },
      include: { employee: { select: { uuid: true } } },
    });
    return row ? toAttendanceDomain(row) : null;
  }

  async listAttendancesByCompany(
    tenantId: bigint,
    companyUuid: string,
    filter?: ListAttendanceFilter,
  ): Promise<Attendance[]> {
    const rows = await prisma.attendance.findMany({
      where: {
        tenantId,
        companyUuid,
        deletedAt: null,
        ...(filter?.employeeId !== undefined ? { employeeId: filter.employeeId } : {}),
        ...(filter?.fromDate || filter?.toDate
          ? {
              attendanceDate: {
                ...(filter.fromDate ? { gte: filter.fromDate } : {}),
                ...(filter.toDate ? { lte: filter.toDate } : {}),
              },
            }
          : {}),
      },
      include: { employee: { select: { uuid: true } } },
      orderBy: [{ attendanceDate: "desc" }, { id: "desc" }],
    });
    return rows.map(toAttendanceDomain);
  }

  async lockAttendancesByPeriod(
    tenantId: bigint,
    companyUuid: string,
    fromDate: Date,
    toDate: Date,
    lockedAt: Date,
    updatedBy?: bigint | null,
  ): Promise<number> {
    const { count } = await prisma.attendance.updateMany({
      where: {
        tenantId,
        companyUuid,
        deletedAt: null,
        isLocked: false,
        attendanceDate: { gte: fromDate, lte: toDate },
      },
      data: {
        isLocked: true,
        lockedAt,
        updatedBy: updatedBy ?? undefined,
      },
    });
    return count;
  }

  async upsertLeaveBalance(
    tenantId: bigint,
    props: UpsertLeaveBalanceProps,
    tx?: RepositoryTransaction,
  ): Promise<LeaveBalance> {
    const client = this.client(tx);
    const existing = await client.leaveBalance.findFirst({
      where: {
        tenantId,
        employeeId: props.employeeId,
        leaveType: props.leaveType as unknown as PrismaLeaveType,
        year: props.year,
        deletedAt: null,
      },
    });
    const row = existing
      ? await client.leaveBalance.update({
          where: { id: existing.id },
          data: { accruedDays: props.accruedDays, updatedBy: props.actorId ?? undefined },
          include: { employee: { select: { uuid: true } } },
        })
      : await client.leaveBalance.create({
          data: {
            uuid: randomUUID(),
            tenantId,
            companyUuid: props.companyUuid,
            employeeId: props.employeeId,
            leaveType: props.leaveType as unknown as PrismaLeaveType,
            year: props.year,
            accruedDays: props.accruedDays,
            createdBy: props.actorId ?? null,
          },
          include: { employee: { select: { uuid: true } } },
        });
    return toLeaveBalanceDomain(row);
  }

  async findLeaveBalance(
    tenantId: bigint,
    employeeId: bigint,
    leaveType: LeaveType,
    year: number,
    tx?: RepositoryTransaction,
  ): Promise<LeaveBalance | null> {
    const row = await this.client(tx).leaveBalance.findFirst({
      where: {
        tenantId,
        employeeId,
        leaveType: leaveType as unknown as PrismaLeaveType,
        year,
        deletedAt: null,
      },
      include: { employee: { select: { uuid: true } } },
    });
    return row ? toLeaveBalanceDomain(row) : null;
  }

  async incrementLeaveBalanceUsed(
    tenantId: bigint,
    leaveBalanceId: bigint,
    daysDelta: string,
    updatedBy?: bigint | null,
    tx?: RepositoryTransaction,
  ): Promise<LeaveBalance> {
    const client = this.client(tx);
    await client.leaveBalance.updateMany({
      where: { id: leaveBalanceId, tenantId, deletedAt: null },
      data: {
        usedDays: { increment: daysDelta },
        updatedBy: updatedBy ?? undefined,
      },
    });
    const row = await client.leaveBalance.findFirst({
      where: { id: leaveBalanceId, tenantId },
      include: { employee: { select: { uuid: true } } },
    });
    return toLeaveBalanceDomain(row as LeaveBalanceModel & { employee?: { uuid: string } });
  }

  async listLeaveBalancesByCompany(
    tenantId: bigint,
    companyUuid: string,
    year?: number,
    employeeId?: bigint,
  ): Promise<LeaveBalance[]> {
    const rows = await prisma.leaveBalance.findMany({
      where: {
        tenantId,
        companyUuid,
        deletedAt: null,
        ...(year !== undefined ? { year } : {}),
        ...(employeeId !== undefined ? { employeeId } : {}),
      },
      include: { employee: { select: { uuid: true } } },
      orderBy: [{ year: "desc" }, { leaveType: "asc" }],
    });
    return rows.map(toLeaveBalanceDomain);
  }

  async createLeaveRequest(tenantId: bigint, props: CreateLeaveRequestProps): Promise<LeaveRequest> {
    const row = await prisma.leaveRequest.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        employeeId: props.employeeId,
        leaveType: props.leaveType as unknown as PrismaLeaveType,
        isPaid: props.isPaid,
        startDate: props.startDate,
        endDate: props.endDate,
        daysRequested: props.daysRequested,
        requestedByUserUuid: props.requestedByUserUuid,
        reason: props.reason ?? null,
        createdBy: props.createdBy ?? null,
      },
      include: { employee: { select: { uuid: true } } },
    });
    return toLeaveRequestDomain(row);
  }

  async updateLeaveRequest(
    tenantId: bigint,
    uuid: string,
    props: UpdateLeaveRequestProps,
    tx?: RepositoryTransaction,
  ): Promise<LeaveRequest> {
    const client = this.client(tx);
    const { count } = await client.leaveRequest.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        status: props.status as unknown as PrismaLeaveStatus | undefined,
        approvedByUserUuid: props.approvedByUserUuid,
        approvedAt: props.approvedAt,
        rejectionReason: props.rejectionReason,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new LeaveRequestNotFoundError(uuid);
    }
    const row = await client.leaveRequest.findFirst({
      where: { tenantId, uuid },
      include: { employee: { select: { uuid: true } } },
    });
    return toLeaveRequestDomain(row as LeaveRequestModel & { employee?: { uuid: string } });
  }

  async findLeaveRequestByUuid(tenantId: bigint, uuid: string): Promise<LeaveRequest | null> {
    const row = await prisma.leaveRequest.findFirst({
      where: { tenantId, uuid, deletedAt: null },
      include: { employee: { select: { uuid: true } } },
    });
    return row ? toLeaveRequestDomain(row) : null;
  }

  async findOverlappingApprovedLeave(
    tenantId: bigint,
    employeeId: bigint,
    startDate: Date,
    endDate: Date,
    excludeUuid?: string,
  ): Promise<LeaveRequest | null> {
    const row = await prisma.leaveRequest.findFirst({
      where: {
        tenantId,
        employeeId,
        deletedAt: null,
        status: { in: [PrismaLeaveStatus.APPROVED, PrismaLeaveStatus.TAKEN] },
        startDate: { lte: endDate },
        endDate: { gte: startDate },
        ...(excludeUuid ? { uuid: { not: excludeUuid } } : {}),
      },
      include: { employee: { select: { uuid: true } } },
    });
    return row ? toLeaveRequestDomain(row) : null;
  }

  async listLeaveRequestsByCompany(
    tenantId: bigint,
    companyUuid: string,
    filter?: ListLeaveRequestFilter,
  ): Promise<LeaveRequest[]> {
    const rows = await prisma.leaveRequest.findMany({
      where: {
        tenantId,
        companyUuid,
        deletedAt: null,
        ...(filter?.employeeId !== undefined ? { employeeId: filter.employeeId } : {}),
        ...(filter?.status ? { status: filter.status as unknown as PrismaLeaveStatus } : {}),
      },
      include: { employee: { select: { uuid: true } } },
      orderBy: [{ startDate: "desc" }, { id: "desc" }],
    });
    return rows.map(toLeaveRequestDomain);
  }

  async createSalaryStructure(tenantId: bigint, props: CreateSalaryStructureProps): Promise<SalaryStructure> {
    const row = await prisma.salaryStructure.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        employeeId: props.employeeId,
        currencyUuid: props.currencyUuid,
        baseSalary: props.baseSalary,
        allowancesTotal: props.allowancesTotal ?? "0.0000",
        incomeTaxRate: props.incomeTaxRate ?? "0.0000",
        insuranceRate: props.insuranceRate ?? "0.0000",
        otherDeductionsTotal: props.otherDeductionsTotal ?? "0.0000",
        effectiveFrom: props.effectiveFrom,
        effectiveTo: props.effectiveTo ?? null,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
      },
      include: { employee: { select: { uuid: true } } },
    });
    return toSalaryStructureDomain(row);
  }

  async findOverlappingSalaryStructure(
    tenantId: bigint,
    employeeId: bigint,
    effectiveFrom: Date,
    effectiveTo: Date | null,
  ): Promise<SalaryStructure | null> {
    const row = await prisma.salaryStructure.findFirst({
      where: {
        tenantId,
        employeeId,
        deletedAt: null,
        ...(effectiveTo ? { effectiveFrom: { lte: effectiveTo } } : {}),
        OR: [{ effectiveTo: null }, { effectiveTo: { gte: effectiveFrom } }],
      },
      include: { employee: { select: { uuid: true } } },
    });
    return row ? toSalaryStructureDomain(row) : null;
  }

  async findEffectiveSalaryStructure(
    tenantId: bigint,
    employeeId: bigint,
    asOfDate: Date,
  ): Promise<SalaryStructure | null> {
    const row = await prisma.salaryStructure.findFirst({
      where: {
        tenantId,
        employeeId,
        deletedAt: null,
        effectiveFrom: { lte: asOfDate },
        OR: [{ effectiveTo: null }, { effectiveTo: { gte: asOfDate } }],
      },
      include: { employee: { select: { uuid: true } } },
      orderBy: { effectiveFrom: "desc" },
    });
    return row ? toSalaryStructureDomain(row) : null;
  }

  async listSalaryStructuresByCompany(
    tenantId: bigint,
    companyUuid: string,
    employeeId?: bigint,
  ): Promise<SalaryStructure[]> {
    const rows = await prisma.salaryStructure.findMany({
      where: {
        tenantId,
        companyUuid,
        deletedAt: null,
        ...(employeeId !== undefined ? { employeeId } : {}),
      },
      include: { employee: { select: { uuid: true } } },
      orderBy: [{ effectiveFrom: "desc" }, { id: "desc" }],
    });
    return rows.map(toSalaryStructureDomain);
  }

  async createPayrollRun(tenantId: bigint, props: CreatePayrollRunProps): Promise<PayrollRun> {
    const row = await prisma.payrollRun.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        runNumber: props.runNumber,
        currencyUuid: props.currencyUuid,
        periodStart: props.periodStart,
        periodEnd: props.periodEnd,
        postingDate: props.postingDate,
        isOffCycle: props.isOffCycle ?? false,
        initiatedByUserUuid: props.initiatedByUserUuid,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
      },
    });
    return toPayrollRunDomain(row);
  }

  async updatePayrollRun(
    tenantId: bigint,
    uuid: string,
    props: UpdatePayrollRunProps,
    tx?: RepositoryTransaction,
  ): Promise<PayrollRun> {
    const client = this.client(tx);
    const { count } = await client.payrollRun.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        status: props.status as unknown as PrismaPayrollRunStatus | undefined,
        totalGrossPay: props.totalGrossPay,
        totalDeductions: props.totalDeductions,
        totalNetPay: props.totalNetPay,
        approvedByUserUuid: props.approvedByUserUuid,
        approvedAt: props.approvedAt,
        journalEntryUuid: props.journalEntryUuid,
        disbursedAt: props.disbursedAt,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new PayrollRunNotFoundError(uuid);
    }
    const row = await client.payrollRun.findFirst({ where: { tenantId, uuid } });
    return toPayrollRunDomain(row as PayrollRunModel);
  }

  async findPayrollRunByUuid(tenantId: bigint, uuid: string): Promise<PayrollRun | null> {
    const row = await prisma.payrollRun.findFirst({ where: { tenantId, uuid, deletedAt: null } });
    return row ? toPayrollRunDomain(row) : null;
  }

  async findPayrollRunByNumber(
    tenantId: bigint,
    companyUuid: string,
    runNumber: string,
  ): Promise<PayrollRun | null> {
    const row = await prisma.payrollRun.findFirst({
      where: { tenantId, companyUuid, runNumber, deletedAt: null },
    });
    return row ? toPayrollRunDomain(row) : null;
  }

  async listPayrollRunsByCompany(
    tenantId: bigint,
    companyUuid: string,
    status?: PayrollRunStatus,
  ): Promise<PayrollRun[]> {
    const rows = await prisma.payrollRun.findMany({
      where: {
        tenantId,
        companyUuid,
        deletedAt: null,
        ...(status ? { status: status as unknown as PrismaPayrollRunStatus } : {}),
      },
      orderBy: [{ periodEnd: "desc" }, { id: "desc" }],
    });
    return rows.map(toPayrollRunDomain);
  }

  async countUnlockedAttendancesInPeriod(
    tenantId: bigint,
    companyUuid: string,
    fromDate: Date,
    toDate: Date,
  ): Promise<number> {
    return prisma.attendance.count({
      where: {
        tenantId,
        companyUuid,
        deletedAt: null,
        isLocked: false,
        attendanceDate: { gte: fromDate, lte: toDate },
      },
    });
  }

  async countPendingLeavesInPeriod(
    tenantId: bigint,
    companyUuid: string,
    fromDate: Date,
    toDate: Date,
  ): Promise<number> {
    return prisma.leaveRequest.count({
      where: {
        tenantId,
        companyUuid,
        deletedAt: null,
        status: PrismaLeaveStatus.REQUESTED,
        startDate: { lte: toDate },
        endDate: { gte: fromDate },
      },
    });
  }

  async replaceRunPayslips(
    tenantId: bigint,
    payrollRunId: bigint,
    payslips: CreatePayslipProps[],
    tx?: RepositoryTransaction,
  ): Promise<Payslip[]> {
    const client = this.client(tx);
    await client.payslip.deleteMany({ where: { tenantId, payrollRunId } });
    const created: Payslip[] = [];
    for (const p of payslips) {
      const row = await client.payslip.create({
        data: {
          uuid: randomUUID(),
          tenantId,
          companyUuid: p.companyUuid,
          payrollRunId: p.payrollRunId,
          employeeId: p.employeeId,
          periodStart: p.periodStart,
          periodEnd: p.periodEnd,
          currencyUuid: p.currencyUuid,
          basePay: p.basePay,
          allowancesAmount: p.allowancesAmount,
          grossPay: p.grossPay,
          incomeTaxAmount: p.incomeTaxAmount,
          insuranceAmount: p.insuranceAmount,
          otherDeductionsAmount: p.otherDeductionsAmount,
          unpaidLeaveDeduction: p.unpaidLeaveDeduction,
          totalDeductions: p.totalDeductions,
          netPay: p.netPay,
          adjustmentOfPayslipUuid: p.adjustmentOfPayslipUuid ?? null,
          createdBy: p.createdBy ?? null,
        },
        include: {
          payrollRun: { select: { uuid: true } },
          employee: { select: { uuid: true } },
        },
      });
      created.push(toPayslipDomain(row));
    }
    return created;
  }

  async markRunPayslipsIssued(
    tenantId: bigint,
    payrollRunId: bigint,
    issuedAt: Date,
    tx?: RepositoryTransaction,
  ): Promise<void> {
    await this.client(tx).payslip.updateMany({
      where: { tenantId, payrollRunId, deletedAt: null },
      data: { issuedAt },
    });
  }

  async findPayslipByUuid(tenantId: bigint, uuid: string): Promise<Payslip | null> {
    const row = await prisma.payslip.findFirst({
      where: { tenantId, uuid, deletedAt: null },
      include: {
        payrollRun: { select: { uuid: true } },
        employee: { select: { uuid: true } },
      },
    });
    return row ? toPayslipDomain(row) : null;
  }

  async listPayslipsByCompany(
    tenantId: bigint,
    companyUuid: string,
    payrollRunId?: bigint,
    employeeId?: bigint,
  ): Promise<Payslip[]> {
    const rows = await prisma.payslip.findMany({
      where: {
        tenantId,
        companyUuid,
        deletedAt: null,
        ...(payrollRunId !== undefined ? { payrollRunId } : {}),
        ...(employeeId !== undefined ? { employeeId } : {}),
      },
      include: {
        payrollRun: { select: { uuid: true } },
        employee: { select: { uuid: true } },
      },
      orderBy: [{ periodEnd: "desc" }, { id: "desc" }],
    });
    return rows.map(toPayslipDomain);
  }
}

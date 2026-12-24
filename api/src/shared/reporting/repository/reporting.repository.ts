import { randomUUID } from "crypto";
import { prisma } from "../../../database/client";
import type {
  Dashboard as PrismaDashboard,
  KpiDefinition as PrismaKpiDefinition,
} from "../../../database/generated/client";
import {
  CreateDashboardProps,
  CreateKpiProps,
  Dashboard,
  FinancialOverviewSnapshot,
  KpiDefinition,
  OperationalReportSnapshot,
  UpdateDashboardProps,
  UpdateKpiProps,
} from "../domain/entities/reporting.entities";
import { KpiCadence, KpiMetricKey, KpiUnit } from "../domain/enums/reporting.enums";
import { IReportingRepository } from "../domain/interfaces/reporting-repository.interface";

function toDecimalString(value: { toFixed(digits: number): string } | number | null | undefined, digits = 4): string {
  if (value === null || value === undefined) {
    return (0).toFixed(digits);
  }
  if (typeof value === "number") {
    return value.toFixed(digits);
  }
  return value.toFixed(digits);
}

function mapDashboard(row: PrismaDashboard): Dashboard {
  const widgets = Array.isArray(row.widgets)
    ? row.widgets.filter((item): item is string => typeof item === "string")
    : [];
  return new Dashboard(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.name,
    row.description,
    row.roleName,
    row.isDefault,
    widgets,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function mapKpi(row: PrismaKpiDefinition): KpiDefinition {
  return new KpiDefinition(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.code,
    row.name,
    row.formulaDescription,
    row.metricKey as KpiMetricKey,
    row.unit as KpiUnit,
    row.targetValue !== null ? row.targetValue.toFixed(4) : null,
    row.cadence as KpiCadence,
    row.isActive,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

/**
 * Read-only cross-module Reporting repository (`03_ARCHITECTURE.md` Ch.18,
 * ADR-040). Queries authoritative module tables exclusively for read-model
 * aggregations; only writes Reporting's own `dashboards` and `kpi_definitions`.
 */
export class PrismaReportingRepository implements IReportingRepository {
  async getFinancialOverview(
    tenantId: bigint,
    companyUuid: string,
  ): Promise<FinancialOverviewSnapshot> {
    const [openPeriods, closedPeriods, postedEntries, postedLineTotals] = await Promise.all([
      prisma.fiscalPeriod.count({
        where: {
          tenantId,
          companyUuid,
          deletedAt: null,
          status: { in: ["OPEN", "REOPENED", "SOFT_CLOSED"] },
        },
      }),
      prisma.fiscalPeriod.count({
        where: {
          tenantId,
          companyUuid,
          deletedAt: null,
          status: "CLOSED",
        },
      }),
      prisma.journalEntry.count({
        where: {
          tenantId,
          companyUuid,
          deletedAt: null,
          status: "POSTED",
        },
      }),
      prisma.journalEntryLine.aggregate({
        where: {
          tenantId,
          companyUuid,
          deletedAt: null,
          journalEntry: {
            deletedAt: null,
            status: "POSTED",
          },
        },
        _sum: {
          debitAmount: true,
          creditAmount: true,
        },
      }),
    ]);

    const hasOpenPeriods = openPeriods > 0 || closedPeriods === 0;
    const reportStatus = hasOpenPeriods ? "PROVISIONAL_UNAUDITED" : "FINAL_CLOSED";
    const statusReason =
      openPeriods > 0
        ? `${openPeriods} Fiscal Period(s) remain Open, Soft-Closed, or Reopened (Ch.81.8).`
        : closedPeriods === 0
          ? "No closed Fiscal Periods exist yet for this Company (Ch.81.8)."
          : `All ${closedPeriods} Fiscal Period(s) are Closed.`;

    return {
      companyUuid,
      reportStatus,
      statusReason,
      openFiscalPeriodsCount: openPeriods,
      closedFiscalPeriodsCount: closedPeriods,
      postedJournalEntriesCount: postedEntries,
      totalPostedDebit: toDecimalString(postedLineTotals._sum.debitAmount),
      totalPostedCredit: toDecimalString(postedLineTotals._sum.creditAmount),
      generatedAt: new Date(),
    };
  }

  async getOperationalSnapshot(
    tenantId: bigint,
    companyUuid: string,
  ): Promise<OperationalReportSnapshot> {
    const [
      openQuotations,
      openSalesOrders,
      postedInvoiceAgg,
      openSalesReturns,
      pendingPurchaseRequests,
      openPurchaseOrders,
      postedBillAgg,
      activeProducts,
      warehouses,
      stockRecords,
      zeroStockRecords,
      activeBankAccounts,
      issuedCheques,
      pendingPayments,
      totalLeads,
      qualifiedLeads,
      convertedLeads,
      openOppAgg,
      crmCustomers,
      activeEmployees,
      unlockedAttendanceRecords,
      pendingLeaveRequests,
      latestPayrollRun,
    ] = await Promise.all([
      prisma.quotation.count({
        where: { tenantId, companyUuid, deletedAt: null, status: { in: ["DRAFT", "SENT"] } },
      }),
      prisma.salesOrder.count({
        where: {
          tenantId,
          companyUuid,
          deletedAt: null,
          status: { in: ["DRAFT", "CONFIRMED", "PARTIALLY_DELIVERED"] },
        },
      }),
      prisma.invoice.aggregate({
        where: {
          tenantId,
          companyUuid,
          deletedAt: null,
          status: { in: ["POSTED", "PARTIALLY_PAID", "PAID"] },
        },
        _count: { _all: true },
        _sum: { totalAmount: true, paidAmount: true, creditedAmount: true },
      }),
      prisma.salesReturn.count({
        where: {
          tenantId,
          companyUuid,
          deletedAt: null,
          status: { in: ["REQUESTED", "APPROVED", "RECEIVED", "INSPECTED"] },
        },
      }),
      prisma.purchaseRequest.count({
        where: {
          tenantId,
          companyUuid,
          deletedAt: null,
          status: { in: ["DRAFT", "PENDING_APPROVAL"] },
        },
      }),
      prisma.purchaseOrder.count({
        where: {
          tenantId,
          companyUuid,
          deletedAt: null,
          status: { in: ["DRAFT", "CONFIRMED", "PARTIALLY_RECEIVED"] },
        },
      }),
      prisma.purchaseInvoice.aggregate({
        where: {
          tenantId,
          companyUuid,
          deletedAt: null,
          status: { in: ["POSTED", "PARTIALLY_PAID", "PAID"] },
        },
        _count: { _all: true },
        _sum: { totalAmount: true, paidAmount: true, debitedAmount: true },
      }),
      prisma.product.count({
        where: { tenantId, companyUuid, deletedAt: null, status: "ACTIVE" },
      }),
      prisma.warehouse.count({
        where: { tenantId, deletedAt: null, status: "ACTIVE" },
      }),
      prisma.stock.count({
        where: { tenantId, companyUuid, deletedAt: null },
      }),
      prisma.stock.count({
        where: { tenantId, companyUuid, deletedAt: null, quantityAvailable: { lte: 0 } },
      }),
      prisma.bankAccount.count({
        where: { tenantId, companyUuid, deletedAt: null, status: "ACTIVE" },
      }),
      prisma.cheque.count({
        where: { tenantId, companyUuid, deletedAt: null, status: "ISSUED" },
      }),
      prisma.payment.count({
        where: {
          tenantId,
          companyUuid,
          deletedAt: null,
          status: { in: ["DRAFT", "PENDING_APPROVAL", "APPROVED"] },
        },
      }),
      prisma.lead.count({
        where: { tenantId, companyUuid, deletedAt: null },
      }),
      prisma.lead.count({
        where: { tenantId, companyUuid, deletedAt: null, status: "QUALIFIED" },
      }),
      prisma.lead.count({
        where: { tenantId, companyUuid, deletedAt: null, status: "CONVERTED" },
      }),
      prisma.opportunity.aggregate({
        where: {
          tenantId,
          companyUuid,
          deletedAt: null,
          stage: { notIn: ["WON", "LOST"] },
        },
        _count: { _all: true },
        _sum: { estimatedValue: true, weightedValue: true },
      }),
      prisma.crmCustomer.count({
        where: { tenantId, companyUuid, deletedAt: null },
      }),
      prisma.employee.count({
        where: {
          tenantId,
          companyUuid,
          deletedAt: null,
          status: { in: ["ON_PROBATION", "ACTIVE", "ON_LEAVE"] },
        },
      }),
      prisma.attendance.count({
        where: { tenantId, companyUuid, deletedAt: null, isLocked: false },
      }),
      prisma.leaveRequest.count({
        where: { tenantId, companyUuid, deletedAt: null, status: "REQUESTED" },
      }),
      prisma.payrollRun.findFirst({
        where: { tenantId, companyUuid, deletedAt: null },
        orderBy: [{ periodEnd: "desc" }, { id: "desc" }],
        select: { totalGrossPay: true, totalNetPay: true },
      }),
    ]);

    const postedInvoicesTotal = Number(postedInvoiceAgg._sum.totalAmount ?? 0);
    const postedInvoicesPaid = Number(postedInvoiceAgg._sum.paidAmount ?? 0);
    const postedInvoicesCredited = Number(postedInvoiceAgg._sum.creditedAmount ?? 0);
    const outstandingAr = Math.max(0, postedInvoicesTotal - postedInvoicesPaid - postedInvoicesCredited);

    const postedBillsTotal = Number(postedBillAgg._sum.totalAmount ?? 0);
    const postedBillsPaid = Number(postedBillAgg._sum.paidAmount ?? 0);
    const postedBillsDebited = Number(postedBillAgg._sum.debitedAmount ?? 0);
    const outstandingAp = Math.max(0, postedBillsTotal - postedBillsPaid - postedBillsDebited);

    return {
      companyUuid,
      generatedAt: new Date(),
      freshness: "REAL_TIME",
      sales: {
        openQuotations,
        openOrders: openSalesOrders,
        postedInvoicesCount: postedInvoiceAgg._count._all,
        postedInvoicesTotal: postedInvoicesTotal.toFixed(4),
        outstandingAr: outstandingAr.toFixed(4),
        openReturns: openSalesReturns,
      },
      purchase: {
        pendingRequests: pendingPurchaseRequests,
        openOrders: openPurchaseOrders,
        postedBillsCount: postedBillAgg._count._all,
        postedBillsTotal: postedBillsTotal.toFixed(4),
        outstandingAp: outstandingAp.toFixed(4),
      },
      inventory: {
        activeProducts,
        warehouses,
        stockRecords,
        zeroStockRecords,
      },
      banking: {
        activeBankAccounts,
        issuedCheques,
        pendingPayments,
      },
      crm: {
        totalLeads,
        qualifiedLeads,
        convertedLeads,
        openOpportunities: openOppAgg._count._all,
        pipelineValue: toDecimalString(openOppAgg._sum.estimatedValue),
        weightedForecast: toDecimalString(openOppAgg._sum.weightedValue),
        crmCustomers,
      },
      payroll: {
        activeEmployees,
        unlockedAttendanceRecords,
        pendingLeaveRequests,
        latestRunGrossPay: toDecimalString(latestPayrollRun?.totalGrossPay),
        latestRunNetPay: toDecimalString(latestPayrollRun?.totalNetPay),
      },
    };
  }

  async createDashboard(tenantId: bigint, props: CreateDashboardProps): Promise<Dashboard> {
    const row = await prisma.dashboard.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        name: props.name,
        description: props.description ?? null,
        roleName: props.roleName,
        isDefault: props.isDefault ?? false,
        widgets: props.widgets,
        createdBy: props.createdBy ?? null,
      },
    });
    return mapDashboard(row);
  }

  async updateDashboard(
    tenantId: bigint,
    uuid: string,
    props: UpdateDashboardProps,
  ): Promise<Dashboard> {
    const existing = await prisma.dashboard.findFirst({
      where: { tenantId, uuid, deletedAt: null },
    });
    if (!existing) {
      throw new Error(`Dashboard '${uuid}' not found during update.`);
    }
    const row = await prisma.dashboard.update({
      where: { id: existing.id },
      data: {
        ...(props.name !== undefined ? { name: props.name } : {}),
        ...(props.description !== undefined ? { description: props.description } : {}),
        ...(props.roleName !== undefined ? { roleName: props.roleName } : {}),
        ...(props.isDefault !== undefined ? { isDefault: props.isDefault } : {}),
        ...(props.widgets !== undefined ? { widgets: props.widgets } : {}),
        ...(props.updatedBy !== undefined ? { updatedBy: props.updatedBy } : {}),
      },
    });
    return mapDashboard(row);
  }

  async findDashboardByUuid(tenantId: bigint, uuid: string): Promise<Dashboard | null> {
    const row = await prisma.dashboard.findFirst({
      where: { tenantId, uuid, deletedAt: null },
    });
    return row ? mapDashboard(row) : null;
  }

  async findDashboardByName(
    tenantId: bigint,
    companyUuid: string,
    name: string,
  ): Promise<Dashboard | null> {
    const row = await prisma.dashboard.findFirst({
      where: { tenantId, companyUuid, name, deletedAt: null },
    });
    return row ? mapDashboard(row) : null;
  }

  async listDashboardsByCompany(tenantId: bigint, companyUuid: string): Promise<Dashboard[]> {
    const rows = await prisma.dashboard.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      orderBy: [{ isDefault: "desc" }, { name: "asc" }],
    });
    return rows.map(mapDashboard);
  }

  async createKpi(tenantId: bigint, props: CreateKpiProps): Promise<KpiDefinition> {
    const row = await prisma.kpiDefinition.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        code: props.code,
        name: props.name,
        formulaDescription: props.formulaDescription,
        metricKey: props.metricKey,
        unit: props.unit,
        targetValue: props.targetValue ?? null,
        cadence: props.cadence ?? KpiCadence.Monthly,
        isActive: props.isActive ?? true,
        createdBy: props.createdBy ?? null,
      },
    });
    return mapKpi(row);
  }

  async updateKpi(tenantId: bigint, uuid: string, props: UpdateKpiProps): Promise<KpiDefinition> {
    const existing = await prisma.kpiDefinition.findFirst({
      where: { tenantId, uuid, deletedAt: null },
    });
    if (!existing) {
      throw new Error(`KPI '${uuid}' not found during update.`);
    }
    const row = await prisma.kpiDefinition.update({
      where: { id: existing.id },
      data: {
        ...(props.name !== undefined ? { name: props.name } : {}),
        ...(props.formulaDescription !== undefined
          ? { formulaDescription: props.formulaDescription }
          : {}),
        ...(props.targetValue !== undefined ? { targetValue: props.targetValue } : {}),
        ...(props.cadence !== undefined ? { cadence: props.cadence } : {}),
        ...(props.isActive !== undefined ? { isActive: props.isActive } : {}),
        ...(props.updatedBy !== undefined ? { updatedBy: props.updatedBy } : {}),
      },
    });
    return mapKpi(row);
  }

  async findKpiByUuid(tenantId: bigint, uuid: string): Promise<KpiDefinition | null> {
    const row = await prisma.kpiDefinition.findFirst({
      where: { tenantId, uuid, deletedAt: null },
    });
    return row ? mapKpi(row) : null;
  }

  async findKpiByCode(
    tenantId: bigint,
    companyUuid: string,
    code: string,
  ): Promise<KpiDefinition | null> {
    const row = await prisma.kpiDefinition.findFirst({
      where: { tenantId, companyUuid, code, deletedAt: null },
    });
    return row ? mapKpi(row) : null;
  }

  async listKpisByCompany(tenantId: bigint, companyUuid: string): Promise<KpiDefinition[]> {
    const rows = await prisma.kpiDefinition.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      orderBy: [{ isActive: "desc" }, { code: "asc" }],
    });
    return rows.map(mapKpi);
  }
}

import { randomUUID } from "crypto";
import { prisma } from "../../../database/client";
import type {
  ApiIntegration as PrismaApiIntegration,
  Attachment as PrismaAttachment,
  ExportLog as PrismaExportLog,
  ImportJob as PrismaImportJob,
  Prisma,
} from "../../../database/generated/client";
import {
  ApiIntegration,
  Attachment,
  ExportLog,
  ImportJob,
  ImportRowError,
} from "../domain/entities/platform.entities";
import {
  ApiIntegrationStatus,
  ExportFormat,
  ExportTargetType,
  ImportJobStatus,
  ImportTargetType,
} from "../domain/enums/platform.enums";
import {
  ExportDatasetResult,
  IPlatformRepository,
} from "../domain/interfaces/platform-repository.interface";

function mapAttachment(row: PrismaAttachment): Attachment {
  return new Attachment(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.entityType,
    row.entityUuid,
    row.fileName,
    row.mimeType,
    row.sizeBytes,
    row.storageKey,
    row.requiredPermissionKey,
    row.uploadedByUserUuid,
    row.retentionUntil,
    row.createdAt,
    row.updatedAt,
    row.deletedAt,
  );
}

function mapImportJob(row: PrismaImportJob): ImportJob {
  const errors = Array.isArray(row.errorReport)
    ? (row.errorReport as unknown as ImportRowError[])
    : [];
  return new ImportJob(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.targetType as ImportTargetType,
    row.fileName,
    row.status as ImportJobStatus,
    row.totalRows,
    row.successRows,
    row.failedRows,
    errors,
    row.initiatedByUserUuid,
    row.approvedByUserUuid,
    row.completedAt,
    row.createdAt,
    row.updatedAt,
  );
}

function mapExportLog(row: PrismaExportLog): ExportLog {
  return new ExportLog(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.targetType as ExportTargetType,
    row.format as ExportFormat,
    row.dateFrom,
    row.dateTo,
    row.rowCount,
    row.exportedByUserUuid,
    row.createdAt,
  );
}

function mapApiIntegration(row: PrismaApiIntegration): ApiIntegration {
  const scopes = Array.isArray(row.grantedScopes)
    ? row.grantedScopes.filter((s): s is string => typeof s === "string")
    : [];
  return new ApiIntegration(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.name,
    row.description,
    row.clientId,
    row.secretHash,
    row.secretPrefix,
    scopes,
    row.status as ApiIntegrationStatus,
    row.authorizedByUserUuid,
    row.authorizedAt,
    row.revokedByUserUuid,
    row.revokedAt,
    row.revocationReason,
    row.createdAt,
    row.updatedAt,
    row.deletedAt,
  );
}

export class PrismaPlatformRepository implements IPlatformRepository {
  async createAttachment(
    tenantId: bigint,
    props: Parameters<IPlatformRepository["createAttachment"]>[1],
  ): Promise<Attachment> {
    const row = await prisma.attachment.create({
      data: { uuid: randomUUID(), tenantId, ...props },
    });
    return mapAttachment(row);
  }

  async findAttachmentByUuid(tenantId: bigint, uuid: string): Promise<Attachment | null> {
    const row = await prisma.attachment.findFirst({
      where: { tenantId, uuid, deletedAt: null },
    });
    return row ? mapAttachment(row) : null;
  }

  async listAttachments(
    tenantId: bigint,
    filter: { companyUuid?: string; entityType?: string; entityUuid?: string },
  ): Promise<Attachment[]> {
    const rows = await prisma.attachment.findMany({
      where: {
        tenantId,
        deletedAt: null,
        ...(filter.companyUuid ? { companyUuid: filter.companyUuid } : {}),
        ...(filter.entityType ? { entityType: filter.entityType } : {}),
        ...(filter.entityUuid ? { entityUuid: filter.entityUuid } : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    return rows.map(mapAttachment);
  }

  async softDeleteAttachment(tenantId: bigint, uuid: string, deletedAt: Date): Promise<void> {
    const existing = await prisma.attachment.findFirst({
      where: { tenantId, uuid, deletedAt: null },
    });
    if (!existing) throw new Error(`Attachment '${uuid}' not found.`);
    await prisma.attachment.update({ where: { id: existing.id }, data: { deletedAt } });
  }

  async createImportJob(
    tenantId: bigint,
    props: Parameters<IPlatformRepository["createImportJob"]>[1],
  ): Promise<ImportJob> {
    const row = await prisma.importJob.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        targetType: props.targetType,
        fileName: props.fileName,
        status: props.status,
        totalRows: props.totalRows,
        successRows: props.successRows,
        failedRows: props.failedRows,
        errorReport: props.errorReport as unknown as Prisma.InputJsonValue,
        initiatedByUserUuid: props.initiatedByUserUuid,
        approvedByUserUuid: props.approvedByUserUuid ?? null,
        completedAt: props.completedAt,
      },
    });
    return mapImportJob(row);
  }

  async findImportJobByUuid(tenantId: bigint, uuid: string): Promise<ImportJob | null> {
    const row = await prisma.importJob.findFirst({ where: { tenantId, uuid } });
    return row ? mapImportJob(row) : null;
  }

  async listImportJobs(tenantId: bigint, companyUuid: string): Promise<ImportJob[]> {
    const rows = await prisma.importJob.findMany({
      where: { tenantId, companyUuid },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 100,
    });
    return rows.map(mapImportJob);
  }

  async createExportLog(
    tenantId: bigint,
    props: Parameters<IPlatformRepository["createExportLog"]>[1],
  ): Promise<ExportLog> {
    const row = await prisma.exportLog.create({
      data: { uuid: randomUUID(), tenantId, ...props },
    });
    return mapExportLog(row);
  }

  async listExportLogs(tenantId: bigint, companyUuid: string): Promise<ExportLog[]> {
    const rows = await prisma.exportLog.findMany({
      where: { tenantId, companyUuid },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 100,
    });
    return rows.map(mapExportLog);
  }

  async buildExportDataset(
    tenantId: bigint,
    companyUuid: string,
    targetType: ExportTargetType,
  ): Promise<ExportDatasetResult> {
    switch (targetType) {
      case ExportTargetType.Customers: {
        const items = await prisma.customer.findMany({
          where: { tenantId, companyUuid, deletedAt: null },
          select: { uuid: true, name: true, status: true, creditLimit: true, paymentTerms: true },
          take: 500,
        });
        return {
          rowCount: items.length,
          rows: items.map((c) => ({
            uuid: c.uuid,
            name: c.name,
            status: c.status,
            creditLimit: c.creditLimit.toFixed(4),
            paymentTerms: c.paymentTerms ?? "",
          })),
        };
      }
      case ExportTargetType.Vendors: {
        const items = await prisma.vendor.findMany({
          where: { tenantId, companyUuid, deletedAt: null },
          select: { uuid: true, name: true, status: true, paymentTerms: true },
          take: 500,
        });
        return {
          rowCount: items.length,
          rows: items.map((v) => ({
            uuid: v.uuid,
            name: v.name,
            status: v.status,
            paymentTerms: v.paymentTerms ?? "",
          })),
        };
      }
      case ExportTargetType.Invoices: {
        const items = await prisma.invoice.findMany({
          where: { tenantId, companyUuid, deletedAt: null },
          select: {
            uuid: true,
            invoiceNumber: true,
            status: true,
            totalAmount: true,
            paidAmount: true,
            postingDate: true,
          },
          take: 500,
        });
        return {
          rowCount: items.length,
          rows: items.map((inv) => ({
            uuid: inv.uuid,
            invoiceNumber: inv.invoiceNumber,
            status: inv.status,
            totalAmount: inv.totalAmount.toFixed(4),
            paidAmount: inv.paidAmount.toFixed(4),
            postingDate: inv.postingDate.toISOString(),
          })),
        };
      }
      case ExportTargetType.Employees: {
        const items = await prisma.employee.findMany({
          where: { tenantId, companyUuid, deletedAt: null },
          select: { uuid: true, employeeCode: true, fullName: true, status: true, designation: true },
          take: 500,
        });
        return {
          rowCount: items.length,
          rows: items.map((e) => ({
            uuid: e.uuid,
            employeeCode: e.employeeCode,
            fullName: e.fullName,
            status: e.status,
            designation: e.designation ?? "",
          })),
        };
      }
      case ExportTargetType.GstSummary: {
        const [salesTax, purchaseTax] = await Promise.all([
          prisma.invoice.aggregate({
            where: { tenantId, companyUuid, deletedAt: null, status: { in: ["POSTED", "PARTIALLY_PAID", "PAID"] } },
            _sum: { taxAmount: true },
          }),
          prisma.purchaseInvoice.aggregate({
            where: { tenantId, companyUuid, deletedAt: null, status: { in: ["POSTED", "PARTIALLY_PAID", "PAID"] } },
            _sum: { taxAmount: true, creditableTaxAmount: true },
          }),
        ]);
        const outputTax = Number(salesTax._sum.taxAmount ?? 0);
        const inputTax = Number(purchaseTax._sum.taxAmount ?? 0);
        const creditableItc = Number(purchaseTax._sum.creditableTaxAmount ?? 0);
        return {
          rowCount: 1,
          rows: [
            {
              companyUuid,
              outputTax: outputTax.toFixed(4),
              inputTax: inputTax.toFixed(4),
              creditableItc: creditableItc.toFixed(4),
              netGstPayable: (outputTax - creditableItc).toFixed(4),
            },
          ],
        };
      }
      case ExportTargetType.FinancialOverview: {
        const [postedCount, lineSum] = await Promise.all([
          prisma.journalEntry.count({ where: { tenantId, companyUuid, deletedAt: null, status: "POSTED" } }),
          prisma.journalEntryLine.aggregate({
            where: { tenantId, companyUuid, deletedAt: null, journalEntry: { deletedAt: null, status: "POSTED" } },
            _sum: { debitAmount: true, creditAmount: true },
          }),
        ]);
        return {
          rowCount: 1,
          rows: [
            {
              companyUuid,
              postedJournalEntriesCount: postedCount,
              totalPostedDebit: (lineSum._sum.debitAmount ?? 0).toString(),
              totalPostedCredit: (lineSum._sum.creditAmount ?? 0).toString(),
            },
          ],
        };
      }
      case ExportTargetType.OperationalReport: {
        const [customers, vendors, invoices, employees] = await Promise.all([
          prisma.customer.count({ where: { tenantId, companyUuid, deletedAt: null } }),
          prisma.vendor.count({ where: { tenantId, companyUuid, deletedAt: null } }),
          prisma.invoice.count({ where: { tenantId, companyUuid, deletedAt: null } }),
          prisma.employee.count({ where: { tenantId, companyUuid, deletedAt: null } }),
        ]);
        return {
          rowCount: 1,
          rows: [{ companyUuid, customers, vendors, invoices, employees }],
        };
      }
    }
  }

  async createApiIntegration(
    tenantId: bigint,
    props: Parameters<IPlatformRepository["createApiIntegration"]>[1],
  ): Promise<ApiIntegration> {
    const row = await prisma.apiIntegration.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        name: props.name,
        description: props.description,
        clientId: props.clientId,
        grantedScopes: props.grantedScopes,
        status: props.status,
      },
    });
    return mapApiIntegration(row);
  }

  async findApiIntegrationByUuid(tenantId: bigint, uuid: string): Promise<ApiIntegration | null> {
    const row = await prisma.apiIntegration.findFirst({
      where: { tenantId, uuid, deletedAt: null },
    });
    return row ? mapApiIntegration(row) : null;
  }

  async listApiIntegrations(tenantId: bigint, companyUuid: string): Promise<ApiIntegration[]> {
    const rows = await prisma.apiIntegration.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    return rows.map(mapApiIntegration);
  }

  async authorizeApiIntegration(
    tenantId: bigint,
    uuid: string,
    props: Parameters<IPlatformRepository["authorizeApiIntegration"]>[2],
  ): Promise<ApiIntegration> {
    const existing = await prisma.apiIntegration.findFirst({
      where: { tenantId, uuid, deletedAt: null },
    });
    if (!existing) throw new Error(`API Integration '${uuid}' not found.`);
    const row = await prisma.apiIntegration.update({
      where: { id: existing.id },
      data: {
        grantedScopes: props.grantedScopes,
        secretHash: props.secretHash,
        secretPrefix: props.secretPrefix,
        status: ApiIntegrationStatus.Active,
        authorizedByUserUuid: props.authorizedByUserUuid,
        authorizedAt: props.authorizedAt,
      },
    });
    return mapApiIntegration(row);
  }

  async revokeApiIntegration(
    tenantId: bigint,
    uuid: string,
    props: Parameters<IPlatformRepository["revokeApiIntegration"]>[2],
  ): Promise<ApiIntegration> {
    const existing = await prisma.apiIntegration.findFirst({
      where: { tenantId, uuid, deletedAt: null },
    });
    if (!existing) throw new Error(`API Integration '${uuid}' not found.`);
    const row = await prisma.apiIntegration.update({
      where: { id: existing.id },
      data: {
        status: ApiIntegrationStatus.Revoked,
        secretHash: null,
        revokedByUserUuid: props.revokedByUserUuid,
        revokedAt: props.revokedAt,
        revocationReason: props.revocationReason,
      },
    });
    return mapApiIntegration(row);
  }
}

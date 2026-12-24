// Aggregates each completed module's router onto the Express app —
// PROJECT_DIRECTORY.md: "Aggregates every module's module.manifest.ts into
// one catalog server.ts/worker.ts mount against," the physical
// implementation of 03_ARCHITECTURE.md Ch.6.7's module registry concept.
//
// Full manifest-driven aggregation (reading each module's
// `module.manifest.ts` to decide what to mount) isn't built yet — the
// manifests now exist and describe each module's public contract, but this
// still registers each completed module's router directly, by name.
// Authentication, Organization, User Management, Authorization,
// Accounting, and Inventory (Product Category) are the only modules
// implemented so far.
//
// jwt-auth + current-tenant are mounted ahead of every module except
// Authentication itself: Authentication's own endpoints (login, refresh,
// logout, forgot/reset-password, mfa/verify) are the token-issuing/
// -exchanging endpoints — by definition reachable before a caller holds an
// access token, so they cannot require one. Organization, User Management,
// Authorization, and Accounting all sit behind a verified identity now — the
// Foundation Readiness Review's top-priority finding
// (09_SECURITY_GUIDELINES.md MTS-001: "never trust a client-supplied tenant
// ID alone").
//
// Organization's mount omits `rewriteHeaderAs` — see
// common/middleware/current-tenant.middleware.ts's header comment for why
// (Organization's own `X-Tenant-Id` header carries a uuid, which this
// middleware cannot derive from the JWT's numeric `tenantId` claim alone).
import { Express } from "express";
import { createDefaultAuthenticationRouter, createAccessTokenVerifier } from "./shared/authentication";
import { createDefaultOrganizationRouter } from "./shared/organization";
import { createDefaultUserManagementRouter } from "./shared/user-management";
import { createDefaultAuthorizationRouter } from "./shared/authorization";
import { createDefaultAccountingRouter } from "./shared/accounting";
import { createDefaultInventoryRouter } from "./shared/inventory";
import {
  createDefaultSalesRouter,
  createDefaultPriceListRouter,
  createDefaultQuotationRouter,
  createDefaultSalesOrderRouter,
  createDefaultDeliveryRouter,
  createDefaultInvoiceRouter,
  createDefaultCreditNoteRouter,
  createDefaultSalesReturnRouter,
  createDefaultCollectionRouter,
} from "./shared/sales";
import {
  createDefaultVendorRouter,
  createDefaultPurchaseRequestRouter,
  createDefaultPurchaseOrderRouter,
  createDefaultGoodsReceiptRouter,
  createDefaultPurchaseInvoiceRouter,
  createDefaultDebitNoteRouter,
  createDefaultPurchaseReturnRouter,
} from "./shared/purchase";
import {
  createDefaultBankAccountRouter,
  createDefaultReceiptRouter,
  createDefaultPaymentRouter,
  createDefaultBankReconciliationRouter,
  createDefaultChequeRouter,
} from "./shared/banking";
import {
  createDefaultActivityRouter,
  createDefaultCrmCustomerRouter,
  createDefaultLeadRouter,
  createDefaultOpportunityRouter,
} from "./shared/crm";
import {
  createDefaultAttendanceRouter,
  createDefaultEmployeeRouter,
  createDefaultLeaveRouter,
  createDefaultPayrollRunRouter,
  createDefaultPayslipRouter,
  createDefaultSalaryStructureRouter,
} from "./shared/payroll";
import {
  createDefaultDashboardRouter,
  createDefaultKpiRouter,
  createDefaultReportRouter,
} from "./shared/reporting";
import { createDefaultAuditRouter } from "./shared/audit";
import { createDefaultNotificationRouter } from "./shared/notification";
import {
  createDefaultApiIntegrationRouter,
  createDefaultAttachmentRouter,
  createDefaultExportRouter,
  createDefaultImportRouter,
} from "./shared/platform";
import {
  createApprovalWorkflowRouter,
  createBusinessLocationRouter,
  createDelegationRouter,
  createTimeZoneRouter,
} from "./shared/governance";
import { createAccountingExtRouter } from "./shared/accounting-ext";
import { createInventoryExtRouter } from "./shared/inventory-ext";
import { createJwtAuthMiddleware } from "./common/middleware/jwt-auth.middleware";
import { createCurrentTenantMiddleware } from "./common/middleware/current-tenant.middleware";
import { ModuleManifest } from "./common/types/module-manifest.interface";
import { authenticationManifest } from "./shared/authentication/module.manifest";
import { organizationManifest } from "./shared/organization/module.manifest";
import { userManagementManifest } from "./shared/user-management/module.manifest";
import { authorizationManifest } from "./shared/authorization/module.manifest";
import { accountingManifest } from "./shared/accounting/module.manifest";
import { inventoryManifest } from "./shared/inventory/module.manifest";
import { salesManifest } from "./shared/sales/module.manifest";
import { purchaseManifest } from "./shared/purchase/module.manifest";
import { bankingManifest } from "./shared/banking/module.manifest";
import { crmManifest } from "./shared/crm/module.manifest";
import { payrollManifest } from "./shared/payroll/module.manifest";
import { reportingManifest } from "./shared/reporting/module.manifest";
import { auditManifest } from "./shared/audit/module.manifest";
import { notificationManifest } from "./shared/notification/module.manifest";
import { platformManifest } from "./shared/platform/module.manifest";
import { governanceManifest } from "./shared/governance/module.manifest";
import { accountingExtManifest } from "./shared/accounting-ext/module.manifest";
import { inventoryExtManifest } from "./shared/inventory-ext/module.manifest";

/**
 * Explicit catalog of the live modules' manifests (PROJECT_DIRECTORY.md
 * "aggregates every module's module.manifest.ts into one catalog";
 * 03_ARCHITECTURE.md Ch.6.7) — maintained by hand alongside the router
 * mounts below, never discovered by filesystem scanning (ADR-009 §3). Read by
 * the platform permissions seed to register each module's declared
 * permissions. Router mounting is not driven by this catalog yet.
 */
export const MODULE_MANIFESTS: readonly ModuleManifest[] = [
  authenticationManifest,
  organizationManifest,
  userManagementManifest,
  authorizationManifest,
  accountingManifest,
  inventoryManifest,
  salesManifest,
  purchaseManifest,
  bankingManifest,
  crmManifest,
  payrollManifest,
  reportingManifest,
  auditManifest,
  notificationManifest,
  platformManifest,
  governanceManifest,
  accountingExtManifest,
  inventoryExtManifest,
];

export function registerModules(app: Express): void {
  app.use("/api/v1/auth", createDefaultAuthenticationRouter());

  // One verifier instance, reused across every protected mount below —
  // each `createJwtAuthMiddleware(...)` call just wraps it as Express
  // middleware, it doesn't re-load keys or re-construct anything.
  const jwtAuthMiddleware = createJwtAuthMiddleware(createAccessTokenVerifier());

  app.use("/api/v1/organization", jwtAuthMiddleware, createCurrentTenantMiddleware(), createDefaultOrganizationRouter());

  app.use(
    "/api/v1/users",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultUserManagementRouter(),
  );

  app.use(
    "/api/v1/authorization",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultAuthorizationRouter(),
  );

  app.use(
    "/api/v1/accounting",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultAccountingRouter(),
  );

  app.use(
    "/api/v1/inventory",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultInventoryRouter(),
  );

  // Resource-named mounts (`/api/v1/customers`, `/api/v1/price-lists`), not
  // module-named (`/api/v1/sales`) — see shared/sales/index.ts's own header
  // comment.
  app.use(
    "/api/v1/customers",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultSalesRouter(),
  );

  app.use(
    "/api/v1/price-lists",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultPriceListRouter(),
  );

  app.use(
    "/api/v1/quotations",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultQuotationRouter(),
  );

  app.use(
    "/api/v1/sales-orders",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultSalesOrderRouter(),
  );

  app.use(
    "/api/v1/deliveries",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultDeliveryRouter(),
  );

  app.use(
    "/api/v1/invoices",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultInvoiceRouter(),
  );

  app.use(
    "/api/v1/credit-notes",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultCreditNoteRouter(),
  );

  app.use(
    "/api/v1/sales-returns",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultSalesReturnRouter(),
  );

  app.use(
    "/api/v1/collections",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultCollectionRouter(),
  );

  app.use(
    "/api/v1/vendors",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultVendorRouter(),
  );

  app.use(
    "/api/v1/purchase-requests",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultPurchaseRequestRouter(),
  );

  app.use(
    "/api/v1/purchase-orders",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultPurchaseOrderRouter(),
  );

  app.use(
    "/api/v1/goods-receipts",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultGoodsReceiptRouter(),
  );

  app.use(
    "/api/v1/purchase-invoices",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultPurchaseInvoiceRouter(),
  );

  app.use(
    "/api/v1/debit-notes",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultDebitNoteRouter(),
  );

  app.use(
    "/api/v1/purchase-returns",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultPurchaseReturnRouter(),
  );

  app.use(
    "/api/v1/bank-accounts",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultBankAccountRouter(),
  );

  app.use(
    "/api/v1/receipts",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultReceiptRouter(),
  );

  app.use(
    "/api/v1/payments",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultPaymentRouter(),
  );

  app.use(
    "/api/v1/bank-reconciliations",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultBankReconciliationRouter(),
  );

  app.use(
    "/api/v1/cheques",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultChequeRouter(),
  );

  app.use(
    "/api/v1/leads",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultLeadRouter(),
  );

  app.use(
    "/api/v1/opportunities",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultOpportunityRouter(),
  );

  app.use(
    "/api/v1/activities",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultActivityRouter(),
  );

  app.use(
    "/api/v1/crm-customers",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultCrmCustomerRouter(),
  );

  app.use(
    "/api/v1/employees",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultEmployeeRouter(),
  );

  app.use(
    "/api/v1/attendances",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultAttendanceRouter(),
  );

  app.use(
    "/api/v1/leaves",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultLeaveRouter(),
  );

  app.use(
    "/api/v1/salary-structures",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultSalaryStructureRouter(),
  );

  app.use(
    "/api/v1/payroll-runs",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultPayrollRunRouter(),
  );

  app.use(
    "/api/v1/payslips",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultPayslipRouter(),
  );

  app.use(
    "/api/v1/reports",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultReportRouter(),
  );

  app.use(
    "/api/v1/dashboards",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultDashboardRouter(),
  );

  app.use(
    "/api/v1/kpis",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultKpiRouter(),
  );

  app.use(
    "/api/v1/audit-logs",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultAuditRouter(),
  );

  app.use(
    "/api/v1/notifications",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultNotificationRouter(),
  );

  app.use(
    "/api/v1/attachments",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultAttachmentRouter(),
  );

  app.use(
    "/api/v1/imports",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultImportRouter(),
  );

  app.use(
    "/api/v1/exports",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultExportRouter(),
  );

  app.use(
    "/api/v1/api-integrations",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultApiIntegrationRouter(),
  );

  app.use(
    "/api/v1/time-zones",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createTimeZoneRouter(),
  );

  app.use(
    "/api/v1/business-locations",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createBusinessLocationRouter(),
  );

  app.use(
    "/api/v1/approval-workflows",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createApprovalWorkflowRouter(),
  );

  app.use(
    "/api/v1/delegations",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDelegationRouter(),
  );

  app.use(
    "/api/v1/accounting-ext",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createAccountingExtRouter(),
  );

  app.use(
    "/api/v1/inventory-ext",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createInventoryExtRouter(),
  );
}

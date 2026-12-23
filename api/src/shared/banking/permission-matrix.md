# Banking Module — Permission Matrix

**Status:** Approved (`12_MODULE_DEVELOPMENT_GUIDE.md` MOD-069, ADR-024).

**Scope:** Bank Accounts (`00_BUSINESS_RULES.md` Ch.61, ADR-024), Receipts (`00_BUSINESS_RULES.md` Ch.62, ADR-025), Payments (`00_BUSINESS_RULES.md` Ch.63, ADR-026), Bank Reconciliation (`00_BUSINESS_RULES.md` Ch.64, ADR-027), and Cheques (`00_BUSINESS_RULES.md` Ch.65, ADR-028).

## Matrix

| Permission key | Action | Resource | PRM-002 category | Use case | Default role(s) |
|---|---|---|---|---|---|
| `banking.bank_account.view` | View or list Bank Accounts | Bank Account | View | `getBankAccount`, `listBankAccountsByCompany` | Accountant |
| `banking.bank_account.create` | Add a new Bank or Cash Account (`BNK-001`, §61.13) | Bank Account | Create | `createBankAccount` | Accountant |
| `banking.bank_account.edit` | Edit Bank Account details (§61.18) | Bank Account | Edit (sensitive, MOD-071) | `updateBankAccount` | Accountant |
| `banking.bank_account.deactivate` | Deactivate an Active Bank Account (`BNK-002`, §61.13) | Bank Account | Delete | `deactivateBankAccount` | Accountant |
| `banking.receipt.view` | View or list Receipts | Receipt | View | `getReceipt`, `listReceiptsByCompany` | Accountant |
| `banking.receipt.create` | Record a Draft Receipt Voucher (`RCP-001`, `RCP-002`) | Receipt | Create | `createReceipt` | Accountant |
| `banking.receipt.post` | Post a Draft Receipt and generate its Journal Entry (`RCP-003`) | Receipt | Approve | `postReceipt` | Accountant |
| `banking.payment.view` | View or list Payments | Payment | View | `getPayment`, `listPaymentsByCompany` | Accountant |
| `banking.payment.create` | Prepare a Draft Payment Voucher (`PAY-001`, `PAY-002`) | Payment | Create | `createPayment` | Accountant |
| `banking.payment.submit` | Submit a Payment for threshold approval (`PAY-003`) | Payment | Edit | `submitPayment` | Accountant |
| `banking.payment.approve` | Approve or reject a Pending Payment (`PAY-004`, `APR-002`) | Payment | Approve | `approvePayment`, `rejectPayment` | Accountant |
| `banking.payment.post` | Post a Payment and generate its disbursement Journal Entry | Payment | Approve | `postPayment` | Accountant |
| `banking.reconciliation.view` | View or list Bank Reconciliations | Reconciliation | View | `getReconciliation`, `listReconciliationsByCompany` | Accountant |
| `banking.reconciliation.create` | Start a Bank Reconciliation against a statement (`REC-001`) | Reconciliation | Create | `createReconciliation` | Accountant |
| `banking.reconciliation.match` | Match lines and post adjusting entries (`REC-002`) | Reconciliation | Edit | `matchReconciliation`, `postReconciliationAdjustment` | Accountant |
| `banking.reconciliation.complete` | Approve and finalize a Matched Reconciliation (`REC-003`) | Reconciliation | Approve | `completeReconciliation` | Accountant |
| `banking.cheque.view` | View or list Cheques | Cheque | View | `getCheque`, `listChequesByCompany` | Accountant |
| `banking.cheque.create` | Register a Cheque linked to a Receipt or Payment (`CHQ-001`) | Cheque | Create | `createCheque` | Accountant |
| `banking.cheque.clear` | Mark an Issued Cheque as Cleared | Cheque | Edit | `clearCheque` | Accountant |
| `banking.cheque.bounce` | Mark an Issued Cheque as Bounced and post reversing JE (`CHQ-002`) | Cheque | Approve | `bounceCheque` | Accountant |
| `banking.cheque.cancel` | Cancel an Issued Cheque and post reversing JE (`CHQ-003`) | Cheque | Delete | `cancelCheque` | Accountant |

## Enforcement

Per `09_SECURITY_GUIDELINES.md` AUTHZ-003, every key is checked both in Presentation (`createPermissionMiddleware`) and authoritatively in Business (`requireBankAccountPermission`). Audit logging stays deferred to Chapter 85 (`ADR-006`).

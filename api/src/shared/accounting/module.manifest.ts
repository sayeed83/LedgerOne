// 03_ARCHITECTURE.md Ch.6.7 module manifest for Accounting (ADR-013 §1).
// Publishes `IAccountingJournalPostingContract` for cross-module posting
// (e.g. Sales Invoice INV-002). Declares no permission keys yet (ADR-009 §1).
import { ModuleManifest } from "../../common/types/module-manifest.interface";

export type {
  IAccountingJournalPostingContract,
  CreateAndPostJournalEntryInput,
  CreateAndPostJournalEntryResult,
  JournalPostingLineInput,
} from "./business/journal-posting-contract.service";
export type {
  IAccountingBankAccountValidationContract,
  BankAccountGlFacts,
} from "./business/bank-account-validation-contract.service";
export {
  createAccountingJournalPostingContract,
  createAccountingBankAccountValidationContract,
} from "./business/accounting.composition";

export const accountingManifest: ModuleManifest = {
  name: "Accounting",
  description: "Owns Financial Years, Fiscal Periods, Currencies, Exchange Rates, Tax, Chart of Accounts, Journal Entries, Ledger, and Financial Reports.",
  permissions: [],
  publishes: {
    contracts: ["IAccountingJournalPostingContract", "IAccountingBankAccountValidationContract"],
    events: [],
  },
  consumes: {
    contracts: [],
    events: [],
  },
};

export default accountingManifest;

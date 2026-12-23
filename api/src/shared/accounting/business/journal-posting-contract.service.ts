// Published Accounting cross-module contract for creating and posting a
// Journal Entry from another module (e.g. Sales Invoice INV-002, ADR-005 §5,
// ADR-013 §1). Wraps existing `createJournalEntry` + `postJournalEntry` without
// leaking Accounting entities or error classes across the module boundary.
import { createJournalEntry } from "./create-journal-entry.service";
import { postJournalEntry } from "./post-journal-entry.service";
import { AccountingDependencies } from "./accounting.composition";

export interface JournalPostingLineInput {
  accountUuid: string;
  debitAmount: string;
  creditAmount: string;
}

export interface CreateAndPostJournalEntryInput {
  tenantId: bigint;
  companyUuid: string;
  postingDate: Date;
  narration: string;
  lines: JournalPostingLineInput[];
  createdBy?: bigint | null;
}

export type CreateAndPostJournalEntryResult =
  | { ok: true; journalEntryUuid: string }
  | { ok: false; reason: string };

export interface IAccountingJournalPostingContract {
  createAndPostJournalEntry(input: CreateAndPostJournalEntryInput): Promise<CreateAndPostJournalEntryResult>;
}

export async function createAndPostJournalEntry(
  input: CreateAndPostJournalEntryInput,
  deps: AccountingDependencies,
): Promise<CreateAndPostJournalEntryResult> {
  try {
    const draft = await createJournalEntry(
      {
        tenantId: input.tenantId,
        companyUuid: input.companyUuid,
        postingDate: input.postingDate,
        narration: input.narration,
        lines: input.lines,
        createdBy: input.createdBy ?? null,
      },
      deps,
    );
    const posted = await postJournalEntry(
      {
        tenantId: input.tenantId,
        journalEntryUuid: draft.uuid,
        updatedBy: input.createdBy ?? null,
      },
      deps,
    );
    return { ok: true, journalEntryUuid: posted.uuid };
  } catch (error) {
    return {
      ok: false,
      reason: error instanceof Error ? error.message : "Journal Entry posting failed.",
    };
  }
}

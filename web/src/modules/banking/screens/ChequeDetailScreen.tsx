"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ChequeStatus } from "@ledgerone/shared-types";
import {
  Alert,
  BookOpenIcon,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Drawer,
  ErrorAlert,
  LoadingButton,
  Skeleton,
  TextInput,
} from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useBounceCheque, useCancelCheque, useCheque, useClearCheque } from "../hooks/use-cheques";
import { getBankingErrorMessage } from "../utils/banking-error-messages";

export function ChequeDetailScreen() {
  const router = useRouter();
  const params = useParams<{ chequeUuid: string }>();
  const chequeUuid = params.chequeUuid;

  const chequeQuery = useCheque(chequeUuid);
  const companyUuid = chequeQuery.data?.companyUuid ?? "";

  const clearCheque = useClearCheque(companyUuid, chequeUuid);
  const bounceCheque = useBounceCheque(companyUuid, chequeUuid);
  const cancelCheque = useCancelCheque(companyUuid, chequeUuid);

  const [actionMode, setActionMode] = useState<"bounce" | "cancel" | null>(null);
  const [reason, setReason] = useState("");

  const cheque = chequeQuery.data;

  return (
    <div>
      <PageHeader
        title="Cheque"
        description="Track clearing, bounce, and cancellation with automatic reversing Journal Entries (Ch.65, CHQ-002/CHQ-003)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/cheques")}>
            Back to Cheques
          </LoadingButton>
        }
      />

      {chequeQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {chequeQuery.isError && (
        <Alert
          variant="error"
          message={getBankingErrorMessage(chequeQuery.error) ?? "Failed to load Cheque."}
        />
      )}

      {cheque && (
        <div className="flex flex-col gap-6">
          <ErrorAlert message={getBankingErrorMessage(clearCheque.error)} />

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <BookOpenIcon className="h-5 w-5" />
                </span>
                <CardTitle>{cheque.chequeNumber}</CardTitle>
                <StatusBadge status={cheque.status} />
              </div>
              {cheque.status === ChequeStatus.Issued && (
                <div className="flex items-center gap-2">
                  <LoadingButton
                    size="sm"
                    isLoading={clearCheque.isPending}
                    loadingLabel="Clearing…"
                    onClick={() => clearCheque.mutate()}
                  >
                    Mark Cleared
                  </LoadingButton>
                  <LoadingButton
                    variant="secondary"
                    size="sm"
                    isLoading={false}
                    onClick={() => {
                      setReason("");
                      setActionMode("bounce");
                    }}
                  >
                    Mark Bounced
                  </LoadingButton>
                  <LoadingButton
                    variant="ghost"
                    size="sm"
                    isLoading={false}
                    onClick={() => {
                      setReason("");
                      setActionMode("cancel");
                    }}
                  >
                    Cancel Cheque
                  </LoadingButton>
                </div>
              )}
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Direction" value={cheque.direction} />
                <Field label="Amount" value={cheque.amount} />
                <Field label="Issue Date" value={cheque.issueDate} />
                <Field label="Expected Clear Date" value={cheque.expectedClearDate ?? "—"} />
                <Field
                  label="Reversal Journal Entry"
                  value={cheque.reversalJournalEntryUuid ?? "None"}
                />
                <Field label="Cleared At" value={cheque.clearedAt?.slice(0, 10) ?? "—"} />
                <Field label="Bounced At" value={cheque.bouncedAt?.slice(0, 10) ?? "—"} />
                <Field label="Cancelled At" value={cheque.cancelledAt?.slice(0, 10) ?? "—"} />
              </dl>
              {cheque.reason && <Field label="Reason" value={cheque.reason} />}
              {cheque.notes && <Field label="Notes" value={cheque.notes} />}
            </CardContent>
          </Card>
        </div>
      )}

      <Drawer
        isOpen={actionMode !== null}
        onClose={() => setActionMode(null)}
        title={actionMode === "bounce" ? "Mark Cheque Bounced" : "Cancel Cheque"}
        description={
          actionMode === "bounce"
            ? "Posts a reversing Journal Entry restoring the underlying obligation (CHQ-002)."
            : "Voids this Issued cheque and posts a reversing Journal Entry if posted (CHQ-003)."
        }
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const mutation = actionMode === "bounce" ? bounceCheque : cancelCheque;
            mutation.mutate(reason.trim() || undefined, {
              onSuccess: () => setActionMode(null),
            });
          }}
        >
          <ErrorAlert
            message={getBankingErrorMessage(actionMode === "bounce" ? bounceCheque.error : cancelCheque.error)}
          />
          <TextInput
            label="Reason"
            placeholder={actionMode === "bounce" ? "Insufficient funds (NSF)" : "Lost or voided"}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={actionMode === "bounce" ? bounceCheque.isPending : cancelCheque.isPending}
            loadingLabel="Processing…"
            className="w-full"
          >
            {actionMode === "bounce" ? "Confirm Bounced & Reverse" : "Confirm Cancel & Reverse"}
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-ink-muted light:text-light-ink-muted">{label}</dt>
      <dd className="mt-1 text-sm text-ink light:text-light-ink">{value}</dd>
    </div>
  );
}

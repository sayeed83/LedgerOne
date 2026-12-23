"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  AccountStatus,
  BankReconciliationLineType,
  BankReconciliationStatus,
  type AccountResponseDto,
} from "@ledgerone/shared-types";
import {
  Alert,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Drawer,
  ErrorAlert,
  LoadingButton,
  Select,
  ShieldCheckIcon,
  Skeleton,
  TextInput,
} from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  useCompleteReconciliation,
  useMatchReconciliation,
  usePostReconciliationAdjustment,
  useReconciliation,
} from "../hooks/use-bank-reconciliations";
import { getBankingErrorMessage } from "../utils/banking-error-messages";

const LINE_TYPE_OPTIONS = [
  { value: BankReconciliationLineType.BankFee, label: "Bank Fee" },
  { value: BankReconciliationLineType.Interest, label: "Interest" },
  { value: BankReconciliationLineType.Adjustment, label: "Adjustment" },
  { value: BankReconciliationLineType.TimingDifference, label: "Timing Difference" },
  { value: BankReconciliationLineType.Receipt, label: "Receipt Match" },
  { value: BankReconciliationLineType.Payment, label: "Payment Match" },
];

export function BankReconciliationDetailScreen() {
  const router = useRouter();
  const params = useParams<{ reconciliationUuid: string }>();
  const reconciliationUuid = params.reconciliationUuid;

  const recQuery = useReconciliation(reconciliationUuid);
  const companyUuid = recQuery.data?.companyUuid ?? "";

  const accountsQuery = useQuery<AccountResponseDto[], ApiError>({
    queryKey: ["accounting", "accounts", "for-rec-select", companyUuid],
    queryFn: () => accountingService.listAccounts({ companyUuid, status: AccountStatus.Active }),
    enabled: Boolean(companyUuid),
  });

  const matchRec = useMatchReconciliation(companyUuid, reconciliationUuid);
  const postAdjustment = usePostReconciliationAdjustment(companyUuid, reconciliationUuid);
  const completeRec = useCompleteReconciliation(companyUuid, reconciliationUuid);

  const [isAddLineOpen, setIsAddLineOpen] = useState(false);
  const [lineType, setLineType] = useState<string>(BankReconciliationLineType.BankFee);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [referenceUuid, setReferenceUuid] = useState("");

  const [adjustLineUuid, setAdjustLineUuid] = useState<string | null>(null);
  const [counterAccountUuid, setCounterAccountUuid] = useState("");

  const accountOptions = useMemo(
    () =>
      (accountsQuery.data ?? [])
        .filter((a) => a.isPostingAccount)
        .map((a) => ({ value: a.uuid, label: `${a.code} — ${a.name}` })),
    [accountsQuery.data],
  );

  const rec = recQuery.data;

  return (
    <div>
      <PageHeader
        title="Bank Reconciliation"
        description="Add reconciling lines, post adjusting entries (e.g. bank fees), and finalize with independent approval (Ch.64)."
        actions={
          <LoadingButton
            variant="ghost"
            size="sm"
            isLoading={false}
            onClick={() => router.push("/bank-reconciliations")}
          >
            Back to Reconciliations
          </LoadingButton>
        }
      />

      {recQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {recQuery.isError && (
        <Alert
          variant="error"
          message={getBankingErrorMessage(recQuery.error) ?? "Failed to load Bank Reconciliation."}
        />
      )}

      {rec && (
        <div className="flex flex-col gap-6">
          <ErrorAlert message={getBankingErrorMessage(completeRec.error)} />

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <ShieldCheckIcon className="h-5 w-5" />
                </span>
                <CardTitle>Statement {rec.statementDate}</CardTitle>
                <StatusBadge status={rec.status} />
              </div>
              <div className="flex items-center gap-2">
                {rec.status !== BankReconciliationStatus.Completed && (
                  <LoadingButton variant="secondary" size="sm" isLoading={false} onClick={() => setIsAddLineOpen(true)}>
                    Add Line &amp; Match
                  </LoadingButton>
                )}
                {rec.status === BankReconciliationStatus.Matched && (
                  <LoadingButton
                    size="sm"
                    isLoading={completeRec.isPending}
                    loadingLabel="Finalizing…"
                    onClick={() => completeRec.mutate()}
                  >
                    Approve &amp; Complete
                  </LoadingButton>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="System Balance" value={rec.systemBalance} />
                <Field label="Statement Ending Balance" value={rec.statementEndingBalance} />
                <Field label="Adjusted System Balance" value={rec.adjustedSystemBalance} />
                <Field label="Timing Differences" value={rec.timingDifferenceTotal} />
                <Field label="Difference" value={rec.differenceAmount} />
                <Field label="Completed At" value={rec.completedAt?.slice(0, 10) ?? "Pending"} />
              </dl>
              {rec.notes && <Field label="Notes" value={rec.notes} />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Reconciling Lines</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              {rec.lines.length === 0 ? (
                <p className="text-sm text-ink-muted light:text-light-ink-muted">No reconciling lines added yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                        <th className="py-2 pr-4">Type</th>
                        <th className="py-2 pr-4">Description</th>
                        <th className="py-2 pr-4">Amount</th>
                        <th className="py-2 pr-4">Journal Entry</th>
                        <th className="py-2">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rec.lines.map((line) => {
                        const isAdjust =
                          line.lineType === BankReconciliationLineType.BankFee ||
                          line.lineType === BankReconciliationLineType.Interest ||
                          line.lineType === BankReconciliationLineType.Adjustment;
                        return (
                          <tr
                            key={line.uuid}
                            className="border-b border-surface-border/60 light:border-light-surface-border/60 last:border-b-0"
                          >
                            <td className="py-3 pr-4">{line.lineType.replace(/_/g, " ")}</td>
                            <td className="py-3 pr-4">{line.description}</td>
                            <td className="py-3 pr-4 font-medium">{line.amount}</td>
                            <td className="py-3 pr-4">{line.journalEntryUuid ?? "—"}</td>
                            <td className="py-3">
                              {isAdjust &&
                                !line.journalEntryUuid &&
                                rec.status !== BankReconciliationStatus.Completed && (
                                  <LoadingButton
                                    size="sm"
                                    variant="ghost"
                                    isLoading={false}
                                    onClick={() => setAdjustLineUuid(line.uuid)}
                                  >
                                    Post Adjustment JE
                                  </LoadingButton>
                                )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <Drawer
        isOpen={isAddLineOpen}
        onClose={() => setIsAddLineOpen(false)}
        title="Add Reconciling Line"
        description="Use negative amounts for bank fees/deductions (e.g. -150.00) and positive amounts for interest/credits."
      >
        {rec && (
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              const existing = rec.lines.map((l) => ({
                lineType: l.lineType,
                referenceUuid: l.referenceUuid,
                description: l.description,
                amount: l.amount,
                isCleared: l.isCleared,
                journalEntryUuid: l.journalEntryUuid,
              }));
              matchRec.mutate(
                {
                  lines: [
                    ...existing,
                    {
                      lineType: lineType as BankReconciliationLineType,
                      referenceUuid: referenceUuid.trim() || null,
                      description: description.trim(),
                      amount: amount.trim(),
                      isCleared: true,
                    },
                  ],
                },
                {
                  onSuccess: () => {
                    setDescription("");
                    setAmount("");
                    setReferenceUuid("");
                    setIsAddLineOpen(false);
                  },
                },
              );
            }}
          >
            <ErrorAlert message={getBankingErrorMessage(matchRec.error)} />
            <Select
              label="Line Type"
              placeholder="Select type"
              options={LINE_TYPE_OPTIONS}
              value={lineType}
              onChange={setLineType}
            />
            <TextInput
              label="Description"
              placeholder="Monthly bank service fee"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
            <TextInput
              label="Signed Amount"
              placeholder="-150.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            <TextInput
              label="Receipt/Payment UUID (optional)"
              placeholder="Optional reference UUID"
              value={referenceUuid}
              onChange={(e) => setReferenceUuid(e.target.value)}
            />
            <LoadingButton
              type="submit"
              isLoading={matchRec.isPending}
              disabled={!description.trim() || !amount.trim()}
              loadingLabel="Matching…"
              className="w-full"
            >
              Add Line &amp; Recalculate
            </LoadingButton>
          </form>
        )}
      </Drawer>

      <Drawer
        isOpen={Boolean(adjustLineUuid)}
        onClose={() => setAdjustLineUuid(null)}
        title="Post Adjusting Journal Entry"
        description="Posts a balanced GL entry for this reconciling line against the Bank Account's GL account."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!adjustLineUuid) return;
            postAdjustment.mutate(
              { lineUuid: adjustLineUuid, counterAccountUuid },
              { onSuccess: () => setAdjustLineUuid(null) },
            );
          }}
        >
          <ErrorAlert message={getBankingErrorMessage(postAdjustment.error)} />
          <Select
            label="Counter Account (Expense / Income)"
            placeholder="Select GL account"
            options={accountOptions}
            value={counterAccountUuid}
            onChange={setCounterAccountUuid}
          />
          <LoadingButton
            type="submit"
            isLoading={postAdjustment.isPending}
            disabled={!counterAccountUuid}
            loadingLabel="Posting…"
            className="w-full"
          >
            Post Adjustment JE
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

"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  BankAccountStatus,
  BankAccountType,
  type AccountResponseDto,
  type CurrencyResponseDto,
} from "@ledgerone/shared-types";
import {
  Alert,
  BuildingIcon,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Drawer,
  ErrorAlert,
  LoadingButton,
  Select,
  Skeleton,
  TextInput,
} from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  useBankAccount,
  useDeactivateBankAccount,
  useUpdateBankAccount,
} from "../hooks/use-bank-accounts";
import { getBankingErrorMessage } from "../utils/banking-error-messages";

const ACCOUNT_TYPE_OPTIONS = [
  { value: BankAccountType.Checking, label: "Checking" },
  { value: BankAccountType.Savings, label: "Savings" },
  { value: BankAccountType.PettyCash, label: "Petty Cash" },
];

export function BankAccountDetailScreen() {
  const router = useRouter();
  const params = useParams<{ bankAccountUuid: string }>();
  const bankAccountUuid = params.bankAccountUuid;

  const bankAccountQuery = useBankAccount(bankAccountUuid);
  const companyUuid = bankAccountQuery.data?.companyUuid ?? "";

  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-select"],
    queryFn: () => accountingService.listCurrencies(),
  });
  const accountsQuery = useQuery<AccountResponseDto[], ApiError>({
    queryKey: ["accounting", "accounts", "for-select", companyUuid],
    queryFn: () => accountingService.listAccounts({ companyUuid }),
    enabled: Boolean(companyUuid),
  });

  const updateBankAccount = useUpdateBankAccount(companyUuid, bankAccountUuid);
  const deactivateBankAccount = useDeactivateBankAccount(companyUuid, bankAccountUuid);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [accountName, setAccountName] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountType, setAccountType] = useState<string>(BankAccountType.Checking);
  const [accountNumber, setAccountNumber] = useState("");
  const [routingCode, setRoutingCode] = useState("");
  const [branchName, setBranchName] = useState("");
  const [notes, setNotes] = useState("");

  const currencyLabel = useMemo(() => {
    const uuid = bankAccountQuery.data?.currencyUuid;
    if (!uuid) return "—";
    const match = (currenciesQuery.data ?? []).find((c) => c.uuid === uuid);
    return match ? `${match.isoCode} — ${match.name}` : uuid;
  }, [currenciesQuery.data, bankAccountQuery.data?.currencyUuid]);

  const glAccountLabel = useMemo(() => {
    const uuid = bankAccountQuery.data?.accountUuid;
    if (!uuid) return "—";
    const match = (accountsQuery.data ?? []).find((a) => a.uuid === uuid);
    return match ? `${match.code} — ${match.name}` : uuid;
  }, [accountsQuery.data, bankAccountQuery.data?.accountUuid]);

  const bankAccount = bankAccountQuery.data;

  const openEditDrawer = () => {
    if (!bankAccount) return;
    setAccountName(bankAccount.accountName);
    setBankName(bankAccount.bankName);
    setAccountType(bankAccount.accountType);
    setAccountNumber("");
    setRoutingCode(bankAccount.routingCode ?? "");
    setBranchName(bankAccount.branchName ?? "");
    setNotes(bankAccount.notes ?? "");
    setIsEditOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="Bank Account"
        description="Bank Account details, 1:1 Chart of Accounts mapping (BNK-001), and deactivation control (BNK-002)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/bank-accounts")}>
            Back to Bank Accounts
          </LoadingButton>
        }
      />

      {bankAccountQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {bankAccountQuery.isError && (
        <Alert
          variant="error"
          message={getBankingErrorMessage(bankAccountQuery.error) ?? "Failed to load Bank Account."}
        />
      )}

      {bankAccount && (
        <div className="flex flex-col gap-6">
          <ErrorAlert message={getBankingErrorMessage(deactivateBankAccount.error)} />

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <BuildingIcon className="h-5 w-5" />
                </span>
                <CardTitle>{bankAccount.accountName}</CardTitle>
                <StatusBadge status={bankAccount.status} />
              </div>
              <div className="flex items-center gap-2">
                <LoadingButton variant="secondary" size="sm" isLoading={false} onClick={openEditDrawer}>
                  Edit Details
                </LoadingButton>
                {bankAccount.status === BankAccountStatus.Active && (
                  <LoadingButton
                    variant="ghost"
                    size="sm"
                    isLoading={deactivateBankAccount.isPending}
                    loadingLabel="Deactivating…"
                    onClick={() => deactivateBankAccount.mutate()}
                  >
                    Deactivate
                  </LoadingButton>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Bank Name" value={bankAccount.bankName} />
                <Field label="Account Type" value={bankAccount.accountType.replace(/_/g, " ")} />
                <Field label="Account Number (Masked)" value={bankAccount.accountNumberMasked} />
                <Field label="Linked GL Account" value={glAccountLabel} />
                <Field label="Currency" value={currencyLabel} />
                <Field label="Routing / IFSC / SWIFT" value={bankAccount.routingCode ?? "—"} />
                <Field label="Branch" value={bankAccount.branchName ?? "—"} />
                <Field
                  label="Deactivated At"
                  value={bankAccount.deactivatedAt ? bankAccount.deactivatedAt.slice(0, 10) : "Active"}
                />
              </dl>
              {bankAccount.notes && <Field label="Notes" value={bankAccount.notes} />}
            </CardContent>
          </Card>
        </div>
      )}

      <Drawer
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Bank Account"
        description="GL Account and Currency mappings remain fixed (BNK-001). Leave Account Number blank to keep the existing number."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            updateBankAccount.mutate(
              {
                accountName: accountName.trim(),
                bankName: bankName.trim(),
                accountType: accountType as BankAccountType,
                ...(accountNumber.trim() ? { accountNumber: accountNumber.trim() } : {}),
                routingCode: routingCode.trim() || null,
                branchName: branchName.trim() || null,
                notes: notes.trim() || null,
              },
              { onSuccess: () => setIsEditOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getBankingErrorMessage(updateBankAccount.error)} />
          <TextInput
            label="Account Name"
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
            required
          />
          <TextInput
            label="Bank Name"
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            required
          />
          <Select
            label="Account Type"
            placeholder="Select account type"
            options={ACCOUNT_TYPE_OPTIONS}
            value={accountType}
            onChange={setAccountType}
          />
          <TextInput
            label="New Account Number (optional)"
            placeholder="Leave blank to keep existing"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
          />
          <TextInput
            label="Routing / IFSC / SWIFT Code"
            value={routingCode}
            onChange={(e) => setRoutingCode(e.target.value)}
          />
          <TextInput
            label="Branch Name"
            value={branchName}
            onChange={(e) => setBranchName(e.target.value)}
          />
          <TextInput
            label="Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={updateBankAccount.isPending}
            disabled={!accountName.trim() || !bankName.trim()}
            loadingLabel="Saving…"
            className="w-full"
          >
            Save Changes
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

"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { VendorStatus } from "@ledgerone/shared-types";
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
  Skeleton,
  TextInput,
} from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  useQualifyVendor,
  useUpdateVendorBanking,
  useUpdateVendorStatus,
  useVendor,
} from "../hooks/use-vendors";
import { getPurchaseErrorMessage } from "../utils/purchase-error-messages";

export function VendorDetailScreen() {
  const router = useRouter();
  const params = useParams<{ vendorUuid: string }>();
  const vendorUuid = params.vendorUuid;

  const vendorQuery = useVendor(vendorUuid);
  const companyUuid = vendorQuery.data?.companyUuid ?? "";

  const qualifyVendor = useQualifyVendor(companyUuid, vendorUuid);
  const updateStatus = useUpdateVendorStatus(companyUuid, vendorUuid);
  const updateBanking = useUpdateVendorBanking(companyUuid, vendorUuid);

  const [isBankingOpen, setIsBankingOpen] = useState(false);
  const [bankName, setBankName] = useState("");
  const [bankAccountName, setBankAccountName] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankRoutingCode, setBankRoutingCode] = useState("");
  const [markVerified, setMarkVerified] = useState(false);

  const vendor = vendorQuery.data;

  const openBankingDrawer = () => {
    if (!vendor) return;
    setBankName(vendor.bankName ?? "");
    setBankAccountName(vendor.bankAccountName ?? "");
    setBankAccountNumber(vendor.bankAccountNumber ?? "");
    setBankRoutingCode(vendor.bankRoutingCode ?? "");
    setMarkVerified(Boolean(vendor.bankingVerifiedAt));
    setIsBankingOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="Vendor"
        description="Supplier master data, qualification lifecycle (VEN-003), and restricted banking details (Ch.54)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/vendors")}>
            Back to Vendors
          </LoadingButton>
        }
      />

      {vendorQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {vendorQuery.isError && (
        <Alert variant="error" message={getPurchaseErrorMessage(vendorQuery.error) ?? "Failed to load Vendor."} />
      )}

      {vendor && (
        <div className="flex flex-col gap-6">
          <ErrorAlert message={getPurchaseErrorMessage(qualifyVendor.error ?? updateStatus.error)} />

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <BuildingIcon className="h-5 w-5" />
                </span>
                <CardTitle>{vendor.name}</CardTitle>
                <StatusBadge status={vendor.status} />
              </div>
              <div className="flex items-center gap-2">
                {vendor.status === VendorStatus.Prospect && (
                  <LoadingButton
                    size="sm"
                    isLoading={qualifyVendor.isPending}
                    loadingLabel="Qualifying…"
                    onClick={() => qualifyVendor.mutate()}
                  >
                    Qualify Vendor
                  </LoadingButton>
                )}
                {vendor.status === VendorStatus.Active && (
                  <LoadingButton
                    variant="ghost"
                    size="sm"
                    isLoading={updateStatus.isPending}
                    onClick={() => updateStatus.mutate({ status: VendorStatus.OnHold })}
                  >
                    Put On Hold
                  </LoadingButton>
                )}
                {vendor.status === VendorStatus.OnHold && (
                  <LoadingButton
                    size="sm"
                    isLoading={updateStatus.isPending}
                    onClick={() => updateStatus.mutate({ status: VendorStatus.Active })}
                  >
                    Reactivate
                  </LoadingButton>
                )}
                {vendor.status !== VendorStatus.Inactive && (
                  <LoadingButton
                    variant="ghost"
                    size="sm"
                    isLoading={updateStatus.isPending}
                    onClick={() => updateStatus.mutate({ status: VendorStatus.Inactive })}
                  >
                    Deactivate
                  </LoadingButton>
                )}
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <Field label="Payment Terms" value={vendor.paymentTerms ?? "—"} />
                <Field label="City" value={vendor.city ?? "—"} />
                <Field label="Country" value={vendor.countryCode ?? "—"} />
                <Field label="Qualified At" value={vendor.qualifiedAt?.slice(0, 10) ?? "Pending"} />
                <Field label="Address" value={[vendor.addressLine1, vendor.addressLine2].filter(Boolean).join(", ") || "—"} />
                <Field label="Region" value={vendor.region ?? "—"} />
                <Field label="Postal Code" value={vendor.postalCode ?? "—"} />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <CardTitle>Banking Details</CardTitle>
              <LoadingButton size="sm" variant="ghost" isLoading={false} onClick={openBankingDrawer}>
                Edit Banking Details
              </LoadingButton>
            </CardHeader>
            <CardContent className="pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <Field label="Bank Name" value={vendor.bankName ?? "—"} />
                <Field label="Account Name" value={vendor.bankAccountName ?? "—"} />
                <Field label="Account Number" value={vendor.bankAccountNumber ?? "—"} />
                <Field label="Routing / IFSC" value={vendor.bankRoutingCode ?? "—"} />
                <Field
                  label="Verification Status"
                  value={vendor.bankingVerifiedAt ? `Verified (${vendor.bankingVerifiedAt.slice(0, 10)})` : "Unverified"}
                />
              </dl>
            </CardContent>
          </Card>
        </div>
      )}

      <Drawer
        isOpen={isBankingOpen}
        onClose={() => setIsBankingOpen(false)}
        title="Update Vendor Banking Details"
        description="Independently verify banking changes before saving (§54.18–§54.19). Requires purchase.vendor.edit_banking."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            updateBanking.mutate(
              {
                bankName: bankName.trim(),
                bankAccountName: bankAccountName.trim(),
                bankAccountNumber: bankAccountNumber.trim(),
                bankRoutingCode: bankRoutingCode.trim(),
                markVerified,
              },
              { onSuccess: () => setIsBankingOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getPurchaseErrorMessage(updateBanking.error)} />
          <TextInput label="Bank Name" value={bankName} onChange={(e) => setBankName(e.target.value)} required />
          <TextInput
            label="Account Name"
            value={bankAccountName}
            onChange={(e) => setBankAccountName(e.target.value)}
            required
          />
          <TextInput
            label="Account Number"
            value={bankAccountNumber}
            onChange={(e) => setBankAccountNumber(e.target.value)}
            required
          />
          <TextInput
            label="Routing / IFSC Code"
            value={bankRoutingCode}
            onChange={(e) => setBankRoutingCode(e.target.value)}
            required
          />
          <label className="flex items-center gap-2 text-xs text-ink-muted light:text-light-ink-muted">
            <input type="checkbox" checked={markVerified} onChange={(e) => setMarkVerified(e.target.checked)} />
            Banking details independently verified (§54.19)
          </label>
          <LoadingButton
            type="submit"
            isLoading={updateBanking.isPending}
            disabled={!bankName.trim() || !bankAccountName.trim() || !bankAccountNumber.trim() || !bankRoutingCode.trim()}
            loadingLabel="Saving…"
            className="w-full"
          >
            Save Banking Details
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

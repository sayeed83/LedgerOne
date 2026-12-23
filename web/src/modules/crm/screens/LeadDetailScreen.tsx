"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  CurrencyStatus,
  LeadSource,
  LeadStatus,
  type CurrencyResponseDto,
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
  Skeleton,
  TextInput,
  UsersIcon,
} from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import * as accountingService from "@/services/accounting.service";
import type { ApiError } from "@/services/api-client";
import {
  useContactLead,
  useDisqualifyLead,
  useLead,
  useQualifyLead,
  useUpdateLead,
} from "../hooks/use-leads";
import { useCreateOpportunityFromLead } from "../hooks/use-opportunities";
import { RelatedActivitiesCard } from "../components/RelatedActivitiesCard";
import { getCrmErrorMessage } from "../utils/crm-error-messages";
import { LEAD_SOURCE_OPTIONS } from "./LeadListScreen";

export function LeadDetailScreen() {
  const router = useRouter();
  const params = useParams<{ leadUuid: string }>();
  const leadUuid = params.leadUuid;

  const leadQuery = useLead(leadUuid);
  const companyUuid = leadQuery.data?.companyUuid ?? "";

  const updateLead = useUpdateLead(companyUuid, leadUuid);
  const contactLead = useContactLead(companyUuid, leadUuid);
  const qualifyLead = useQualifyLead(companyUuid, leadUuid);
  const disqualifyLead = useDisqualifyLead(companyUuid, leadUuid);
  const createOpportunityFromLead = useCreateOpportunityFromLead(companyUuid, leadUuid);
  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-lead-convert"],
    queryFn: () => accountingService.listCurrencies(CurrencyStatus.Active),
  });

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [source, setSource] = useState<string>(LeadSource.Website);
  const [notes, setNotes] = useState("");

  const [isDisqualifyOpen, setIsDisqualifyOpen] = useState(false);
  const [disqualifyReason, setDisqualifyReason] = useState("");

  const [isConvertOpen, setIsConvertOpen] = useState(false);
  const [oppTitle, setOppTitle] = useState("");
  const [oppCurrencyUuid, setOppCurrencyUuid] = useState("");
  const [oppEstimatedValue, setOppEstimatedValue] = useState("");
  const [oppExpectedCloseDate, setOppExpectedCloseDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });

  const lead = leadQuery.data;
  const actionError =
    contactLead.error ?? qualifyLead.error ?? disqualifyLead.error ?? createOpportunityFromLead.error;

  const openEdit = () => {
    if (!lead) return;
    setFullName(lead.fullName);
    setOrganizationName(lead.organizationName ?? "");
    setEmail(lead.email ?? "");
    setPhone(lead.phone ?? "");
    setSource(lead.source);
    setNotes(lead.notes ?? "");
    setIsEditOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="Lead"
        description="Qualify, retain, or convert prospective contacts to Opportunities (Ch.71, LED-001–LED-003)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/leads")}>
            Back to Leads
          </LoadingButton>
        }
      />

      {leadQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {leadQuery.isError && (
        <Alert variant="error" message={getCrmErrorMessage(leadQuery.error) ?? "Failed to load Lead."} />
      )}

      {lead && (
        <div className="flex flex-col gap-6">
          <ErrorAlert message={getCrmErrorMessage(actionError)} />

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <UsersIcon className="h-5 w-5" />
                </span>
                <CardTitle>{lead.fullName}</CardTitle>
                <StatusBadge status={lead.status} />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {lead.status !== LeadStatus.Converted && (
                  <LoadingButton size="sm" variant="secondary" isLoading={false} onClick={openEdit}>
                    Edit
                  </LoadingButton>
                )}
                {lead.status === LeadStatus.New && (
                  <LoadingButton
                    size="sm"
                    isLoading={contactLead.isPending}
                    loadingLabel="Updating…"
                    onClick={() => contactLead.mutate()}
                  >
                    Mark Contacted
                  </LoadingButton>
                )}
                {(lead.status === LeadStatus.Contacted || lead.status === LeadStatus.Disqualified) && (
                  <LoadingButton
                    size="sm"
                    isLoading={qualifyLead.isPending}
                    loadingLabel="Qualifying…"
                    onClick={() => qualifyLead.mutate()}
                  >
                    {lead.status === LeadStatus.Disqualified ? "Re-Qualify" : "Qualify"}
                  </LoadingButton>
                )}
                {(lead.status === LeadStatus.New ||
                  lead.status === LeadStatus.Contacted ||
                  lead.status === LeadStatus.Qualified) && (
                  <LoadingButton
                    size="sm"
                    variant="ghost"
                    isLoading={false}
                    onClick={() => setIsDisqualifyOpen(true)}
                  >
                    Disqualify
                  </LoadingButton>
                )}
                {lead.status === LeadStatus.Qualified && (
                  <LoadingButton
                    size="sm"
                    isLoading={false}
                    onClick={() => {
                      if (!oppTitle && lead.organizationName) {
                        setOppTitle(`${lead.organizationName} Opportunity`);
                      } else if (!oppTitle) {
                        setOppTitle(`${lead.fullName} Opportunity`);
                      }
                      setIsConvertOpen(true);
                    }}
                  >
                    Convert to Opportunity
                  </LoadingButton>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Organization" value={lead.organizationName ?? "—"} />
                <Field label="Email" value={lead.email ?? "—"} />
                <Field label="Phone" value={lead.phone ?? "—"} />
                <Field label="Source" value={lead.source.replace(/_/g, " ")} />
                <Field label="Disqualification Reason" value={lead.disqualificationReason ?? "—"} />
                <Field label="Converted Opportunity" value={lead.convertedOpportunityUuid ?? "—"} />
              </dl>
              {lead.notes && <Field label="Notes" value={lead.notes} />}
            </CardContent>
          </Card>

          <RelatedActivitiesCard companyUuid={lead.companyUuid} leadUuid={lead.uuid} />
        </div>
      )}

      <Drawer
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Lead"
        description="Update contact details and source. Disqualified Leads are retained (LED-003)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            updateLead.mutate(
              {
                fullName: fullName.trim(),
                organizationName: organizationName.trim() || null,
                email: email.trim() || null,
                phone: phone.trim() || null,
                source: source as LeadSource,
                notes: notes.trim() || null,
              },
              { onSuccess: () => setIsEditOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getCrmErrorMessage(updateLead.error)} />
          <TextInput label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          <TextInput
            label="Organization"
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
          />
          <TextInput label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextInput label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Select
            label="Lead Source"
            placeholder="Select source"
            options={LEAD_SOURCE_OPTIONS}
            value={source}
            onChange={setSource}
          />
          <TextInput label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <LoadingButton
            type="submit"
            isLoading={updateLead.isPending}
            disabled={!fullName.trim() || (!email.trim() && !phone.trim())}
            loadingLabel="Saving…"
            className="w-full"
          >
            Save Changes
          </LoadingButton>
        </form>
      </Drawer>

      <Drawer
        isOpen={isDisqualifyOpen}
        onClose={() => setIsDisqualifyOpen(false)}
        title="Disqualify Lead"
        description="Retains the Lead for future re-engagement rather than deleting it (LED-003)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            disqualifyLead.mutate(
              { reason: disqualifyReason.trim() || null },
              {
                onSuccess: () => {
                  setIsDisqualifyOpen(false);
                  setDisqualifyReason("");
                },
              },
            );
          }}
        >
          <ErrorAlert message={getCrmErrorMessage(disqualifyLead.error)} />
          <TextInput
            label="Reason"
            placeholder="Optional explanation (e.g., no budget this quarter)"
            value={disqualifyReason}
            onChange={(e) => setDisqualifyReason(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={disqualifyLead.isPending}
            loadingLabel="Disqualifying…"
            className="w-full"
          >
            Confirm Disqualification
          </LoadingButton>
        </form>
      </Drawer>

      <Drawer
        isOpen={isConvertOpen}
        onClose={() => setIsConvertOpen(false)}
        title="Convert Lead to Opportunity"
        description="Atomically creates an Opportunity (Ch.72) and marks this Qualified Lead as Converted (LED-002)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createOpportunityFromLead.mutate(
              {
                leadUuid,
                title: oppTitle.trim(),
                currencyUuid: oppCurrencyUuid,
                estimatedValue: oppEstimatedValue.trim(),
                expectedCloseDate: oppExpectedCloseDate,
              },
              {
                onSuccess: (created) => {
                  setIsConvertOpen(false);
                  router.push(`/opportunities/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getCrmErrorMessage(createOpportunityFromLead.error)} />
          <TextInput
            label="Opportunity Title"
            placeholder="Acme Manufacturing Deal"
            value={oppTitle}
            onChange={(e) => setOppTitle(e.target.value)}
            required
          />
          <Select
            label="Currency"
            placeholder="Select currency"
            options={(currenciesQuery.data ?? []).map((c) => ({
              value: c.uuid,
              label: `${c.isoCode} — ${c.name}`,
            }))}
            value={oppCurrencyUuid}
            onChange={setOppCurrencyUuid}
          />
          <TextInput
            label="Estimated Value"
            placeholder="50000"
            value={oppEstimatedValue}
            onChange={(e) => setOppEstimatedValue(e.target.value)}
            required
          />
          <TextInput
            label="Expected Close Date"
            type="date"
            value={oppExpectedCloseDate}
            onChange={(e) => setOppExpectedCloseDate(e.target.value)}
            required
          />
          <LoadingButton
            type="submit"
            isLoading={createOpportunityFromLead.isPending}
            disabled={!oppTitle.trim() || !oppCurrencyUuid || !oppEstimatedValue.trim() || !oppExpectedCloseDate}
            loadingLabel="Converting…"
            className="w-full"
          >
            Convert &amp; Create Opportunity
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

"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  OpportunityLossReason,
  OpportunityStage,
  type CurrencyResponseDto,
} from "@ledgerone/shared-types";
import {
  Alert,
  BarChartIcon,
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
  useLoseOpportunity,
  useOpportunity,
  useUpdateOpportunity,
  useUpdateOpportunityStage,
  useWinOpportunity,
} from "../hooks/use-opportunities";
import { getCrmErrorMessage } from "../utils/crm-error-messages";
import { RelatedActivitiesCard } from "../components/RelatedActivitiesCard";

const OPEN_STAGE_OPTIONS = [
  { value: OpportunityStage.Qualification, label: "Qualification (10%)" },
  { value: OpportunityStage.NeedsAnalysis, label: "Needs Analysis (25%)" },
  { value: OpportunityStage.Proposal, label: "Proposal (50%)" },
  { value: OpportunityStage.Negotiation, label: "Negotiation (70%)" },
];

const LOSS_REASON_OPTIONS = [
  { value: OpportunityLossReason.Price, label: "Price" },
  { value: OpportunityLossReason.Competitor, label: "Competitor" },
  { value: OpportunityLossReason.Timing, label: "Timing" },
  { value: OpportunityLossReason.NoBudget, label: "No Budget" },
  { value: OpportunityLossReason.NoDecision, label: "No Decision" },
  { value: OpportunityLossReason.RequirementsMismatch, label: "Requirements Mismatch" },
  { value: OpportunityLossReason.Other, label: "Other" },
];

export function OpportunityDetailScreen() {
  const router = useRouter();
  const params = useParams<{ opportunityUuid: string }>();
  const opportunityUuid = params.opportunityUuid;

  const opportunityQuery = useOpportunity(opportunityUuid);
  const companyUuid = opportunityQuery.data?.companyUuid ?? "";

  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-opportunity-detail"],
    queryFn: () => accountingService.listCurrencies(),
  });

  const updateOpportunity = useUpdateOpportunity(companyUuid, opportunityUuid);
  const updateStage = useUpdateOpportunityStage(companyUuid, opportunityUuid);
  const winOpp = useWinOpportunity(companyUuid, opportunityUuid);
  const loseOpp = useLoseOpportunity(companyUuid, opportunityUuid);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [estimatedValue, setEstimatedValue] = useState("");
  const [expectedCloseDate, setExpectedCloseDate] = useState("");
  const [notes, setNotes] = useState("");

  const [isStageOpen, setIsStageOpen] = useState(false);
  const [selectedStage, setSelectedStage] = useState<string>(OpportunityStage.NeedsAnalysis);

  const [isWinOpen, setIsWinOpen] = useState(false);
  const [salesQuotationUuid, setSalesQuotationUuid] = useState("");
  const [salesOrderUuid, setSalesOrderUuid] = useState("");

  const [isLoseOpen, setIsLoseOpen] = useState(false);
  const [lossReason, setLossReason] = useState<string>(OpportunityLossReason.Price);
  const [lossNotes, setLossNotes] = useState("");

  const opp = opportunityQuery.data;
  const isClosed = opp
    ? opp.stage === OpportunityStage.Won || opp.stage === OpportunityStage.Lost
    : false;

  const currencyLabel = useMemo(() => {
    const uuid = opp?.currencyUuid;
    if (!uuid) return "—";
    const match = (currenciesQuery.data ?? []).find((c) => c.uuid === uuid);
    return match ? `${match.isoCode} — ${match.name}` : uuid;
  }, [currenciesQuery.data, opp?.currencyUuid]);

  const openEdit = () => {
    if (!opp) return;
    setTitle(opp.title);
    setEstimatedValue(opp.estimatedValue);
    setExpectedCloseDate(opp.expectedCloseDate);
    setNotes(opp.notes ?? "");
    setIsEditOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="Opportunity"
        description="Manage pipeline stage, weighted forecast (OPP-002), and Won/Lost handoff (OPP-003, OPP-004)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/opportunities")}>
            Back to Opportunities
          </LoadingButton>
        }
      />

      {opportunityQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {opportunityQuery.isError && (
        <Alert
          variant="error"
          message={getCrmErrorMessage(opportunityQuery.error) ?? "Failed to load Opportunity."}
        />
      )}

      {opp && (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <BarChartIcon className="h-5 w-5" />
                </span>
                <CardTitle>{opp.title}</CardTitle>
                <StatusBadge status={opp.stage} />
              </div>
              {!isClosed && (
                <div className="flex flex-wrap items-center gap-2">
                  <LoadingButton size="sm" variant="secondary" isLoading={false} onClick={openEdit}>
                    Edit
                  </LoadingButton>
                  <LoadingButton
                    size="sm"
                    variant="secondary"
                    isLoading={false}
                    onClick={() => {
                      setSelectedStage(opp.stage);
                      setIsStageOpen(true);
                    }}
                  >
                    Change Stage
                  </LoadingButton>
                  <LoadingButton size="sm" isLoading={false} onClick={() => setIsWinOpen(true)}>
                    Mark Won
                  </LoadingButton>
                  <LoadingButton size="sm" variant="ghost" isLoading={false} onClick={() => setIsLoseOpen(true)}>
                    Mark Lost
                  </LoadingButton>
                </div>
              )}
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Currency" value={currencyLabel} />
                <Field label="Estimated Value" value={opp.estimatedValue} />
                <Field label="Probability" value={`${opp.probabilityPercent}%`} />
                <Field label="Weighted Forecast" value={opp.weightedValue} />
                <Field label="Expected Close Date" value={opp.expectedCloseDate} />
                <Field label="Loss Reason" value={opp.lossReason ? opp.lossReason.replace(/_/g, " ") : "—"} />
                <Field label="Loss Notes" value={opp.lossNotes ?? "—"} />
                <Field label="Sales Quotation Link" value={opp.salesQuotationUuid ?? "—"} />
                <Field label="Sales Order Link" value={opp.salesOrderUuid ?? "—"} />
              </dl>
              {opp.notes && <Field label="Notes" value={opp.notes} />}
            </CardContent>
          </Card>

          <RelatedActivitiesCard companyUuid={opp.companyUuid} opportunityUuid={opp.uuid} />
        </div>
      )}

      <Drawer
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Opportunity"
        description="Update title, estimated value, or expected close date (OPP-001)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            updateOpportunity.mutate(
              {
                title: title.trim(),
                estimatedValue: estimatedValue.trim(),
                expectedCloseDate,
                notes: notes.trim() || null,
              },
              { onSuccess: () => setIsEditOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getCrmErrorMessage(updateOpportunity.error)} />
          <TextInput label="Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <TextInput
            label="Estimated Value"
            value={estimatedValue}
            onChange={(e) => setEstimatedValue(e.target.value)}
            required
          />
          <TextInput
            label="Expected Close Date"
            type="date"
            value={expectedCloseDate}
            onChange={(e) => setExpectedCloseDate(e.target.value)}
            required
          />
          <TextInput label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <LoadingButton
            type="submit"
            isLoading={updateOpportunity.isPending}
            disabled={!title.trim() || !estimatedValue.trim() || !expectedCloseDate}
            loadingLabel="Saving…"
            className="w-full"
          >
            Save Changes
          </LoadingButton>
        </form>
      </Drawer>

      <Drawer
        isOpen={isStageOpen}
        onClose={() => setIsStageOpen(false)}
        title="Update Pipeline Stage"
        description="Stages may be skipped (Ch.72.12). Probability and weighted forecast recalculate automatically (OPP-002)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            updateStage.mutate(
              { stage: selectedStage as OpportunityStage },
              { onSuccess: () => setIsStageOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getCrmErrorMessage(updateStage.error)} />
          <Select
            label="Stage"
            placeholder="Select stage"
            options={OPEN_STAGE_OPTIONS}
            value={selectedStage}
            onChange={setSelectedStage}
          />
          <LoadingButton
            type="submit"
            isLoading={updateStage.isPending}
            loadingLabel="Updating…"
            className="w-full"
          >
            Update Stage
          </LoadingButton>
        </form>
      </Drawer>

      <Drawer
        isOpen={isWinOpen}
        onClose={() => setIsWinOpen(false)}
        title="Mark Opportunity Won"
        description="Optionally link Sales Quotation/Order UUIDs. Does not auto-create Sales records (OPP-004)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            winOpp.mutate(
              {
                salesQuotationUuid: salesQuotationUuid.trim() || null,
                salesOrderUuid: salesOrderUuid.trim() || null,
              },
              { onSuccess: () => setIsWinOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getCrmErrorMessage(winOpp.error)} />
          <TextInput
            label="Sales Quotation UUID (optional)"
            value={salesQuotationUuid}
            onChange={(e) => setSalesQuotationUuid(e.target.value)}
          />
          <TextInput
            label="Sales Order UUID (optional)"
            value={salesOrderUuid}
            onChange={(e) => setSalesOrderUuid(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={winOpp.isPending}
            loadingLabel="Closing…"
            className="w-full"
          >
            Confirm Won
          </LoadingButton>
        </form>
      </Drawer>

      <Drawer
        isOpen={isLoseOpen}
        onClose={() => setIsLoseOpen(false)}
        title="Mark Opportunity Lost"
        description="A loss reason is mandatory for loss-analysis reporting (OPP-003)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            loseOpp.mutate(
              {
                lossReason: lossReason as OpportunityLossReason,
                lossNotes: lossNotes.trim() || null,
              },
              { onSuccess: () => setIsLoseOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getCrmErrorMessage(loseOpp.error)} />
          <Select
            label="Loss Reason (OPP-003)"
            placeholder="Select reason"
            options={LOSS_REASON_OPTIONS}
            value={lossReason}
            onChange={setLossReason}
          />
          <TextInput
            label="Loss Notes"
            placeholder="Optional explanation"
            value={lossNotes}
            onChange={(e) => setLossNotes(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={loseOpp.isPending}
            disabled={!lossReason}
            loadingLabel="Closing…"
            className="w-full"
          >
            Confirm Lost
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

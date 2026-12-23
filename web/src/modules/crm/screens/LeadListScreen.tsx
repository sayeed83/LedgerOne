"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createColumnHelper } from "@tanstack/react-table";
import { LeadSource, type LeadResponseDto } from "@ledgerone/shared-types";
import { Drawer, ErrorAlert, LoadingButton, Select, TextInput, UsersIcon } from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useCreateLead, useLeadsByCompany } from "../hooks/use-leads";
import { getCrmErrorMessage } from "../utils/crm-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<LeadResponseDto>();

export const LEAD_SOURCE_OPTIONS = [
  { value: LeadSource.Website, label: "Website" },
  { value: LeadSource.Referral, label: "Referral" },
  { value: LeadSource.TradeShow, label: "Trade Show" },
  { value: LeadSource.ColdOutreach, label: "Cold Outreach" },
  { value: LeadSource.Partner, label: "Partner" },
  { value: LeadSource.SocialMedia, label: "Social Media" },
  { value: LeadSource.Other, label: "Other" },
];

export function LeadListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Leads"
        description="Capture, contact, qualify, retain, and convert prospective contacts into Opportunities (Ch.71, LED-001–LED-003)."
      />
      <CompanyContextBar />
      {companyUuid && <LeadsTable companyUuid={companyUuid} />}
    </div>
  );
}

function LeadsTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const leadsQuery = useLeadsByCompany(companyUuid);
  const createLead = useCreateLead(companyUuid);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [source, setSource] = useState<string>(LeadSource.Website);
  const [notes, setNotes] = useState("");

  const filtered = useMemo(() => {
    const items = leadsQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (l) =>
        l.fullName.toLowerCase().includes(term) ||
        (l.organizationName ?? "").toLowerCase().includes(term) ||
        (l.email ?? "").toLowerCase().includes(term) ||
        l.source.toLowerCase().includes(term) ||
        l.status.toLowerCase().includes(term),
    );
  }, [leadsQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("fullName", { header: "Name" }),
      columnHelper.accessor("organizationName", {
        header: "Organization",
        cell: (info) => info.getValue() ?? "—",
      }),
      columnHelper.accessor("email", {
        header: "Email",
        cell: (info) => info.getValue() ?? "—",
      }),
      columnHelper.accessor("phone", {
        header: "Phone",
        cell: (info) => info.getValue() ?? "—",
      }),
      columnHelper.accessor("source", {
        header: "Source",
        cell: (info) => info.getValue().replace(/_/g, " "),
      }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
    ],
    [],
  );

  const hasContactMethod = Boolean(email.trim() || phone.trim());

  return (
    <div>
      <Toolbar>
        <SearchBox
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search by name, organization, email, source, or status…"
        />
        <LoadingButton size="sm" isLoading={false} onClick={() => setIsCreateOpen(true)}>
          Add Lead
        </LoadingButton>
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={leadsQuery.isLoading}
        isError={leadsQuery.isError}
        errorMessage={getCrmErrorMessage(leadsQuery.error)}
        emptyIcon={<UsersIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Leads match your search" : "No Leads yet"}
        emptyDescription={
          search
            ? "Try a different search term."
            : "Add a prospective contact with its source (LED-001) and email or phone."
        }
        onRowClick={(lead) => router.push(`/leads/${lead.uuid}`)}
        getRowKey={(lead) => lead.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Add Lead"
        description="Source and at least one contact method (email or phone) are required (LED-001, Ch.71.8)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createLead.mutate(
              {
                companyUuid,
                fullName: fullName.trim(),
                organizationName: organizationName.trim() || null,
                email: email.trim() || null,
                phone: phone.trim() || null,
                source: source as LeadSource,
                notes: notes.trim() || null,
              },
              {
                onSuccess: (created) => {
                  setIsCreateOpen(false);
                  router.push(`/leads/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getCrmErrorMessage(createLead.error)} />
          <TextInput
            label="Full Name"
            placeholder="Priya Nair"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <TextInput
            label="Organization"
            placeholder="Acme Manufacturing"
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
          />
          <TextInput
            label="Email"
            type="email"
            placeholder="priya@acme.example"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <TextInput
            label="Phone"
            placeholder="+91-9876543210"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <Select
            label="Lead Source (LED-001)"
            placeholder="Select source"
            options={LEAD_SOURCE_OPTIONS}
            value={source}
            onChange={setSource}
          />
          <TextInput
            label="Notes"
            placeholder="Initial inquiry context"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={createLead.isPending}
            disabled={!fullName.trim() || !hasContactMethod || !source}
            loadingLabel="Creating…"
            className="w-full"
          >
            Create Lead
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}

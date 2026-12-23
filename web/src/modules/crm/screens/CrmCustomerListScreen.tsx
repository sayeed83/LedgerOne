"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import {
  CrmCommunicationPreference,
  type CrmCustomerResponseDto,
  type LeadSource,
  type UserResponseDto,
} from "@ledgerone/shared-types";
import { Drawer, ErrorAlert, LoadingButton, Select, TextInput, UsersIcon } from "@ledgerone/ui";
import * as userManagementService from "@/services/user-management.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useCreateCrmCustomer, useCrmCustomersByCompany } from "../hooks/use-crm-customers";
import { getCrmErrorMessage } from "../utils/crm-error-messages";
import { LEAD_SOURCE_OPTIONS } from "./LeadListScreen";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<CrmCustomerResponseDto>();

export const COMMUNICATION_PREF_OPTIONS = [
  { value: CrmCommunicationPreference.Email, label: "Email" },
  { value: CrmCommunicationPreference.Phone, label: "Phone" },
  { value: CrmCommunicationPreference.InPerson, label: "In Person" },
  { value: CrmCommunicationPreference.WhatsApp, label: "WhatsApp" },
  { value: CrmCommunicationPreference.Other, label: "Other" },
];

export function CrmCustomerListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="CRM Customers"
        description="Relationship-management view separate from transactional Sales Customers (Ch.45, Ch.74, CRC-001–CRC-003)."
      />
      <CompanyContextBar />
      {companyUuid && <CrmCustomersTable companyUuid={companyUuid} />}
    </div>
  );
}

function CrmCustomersTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const customersQuery = useCrmCustomersByCompany(companyUuid);
  const createCustomer = useCreateCrmCustomer(companyUuid);
  const usersQuery = useQuery<UserResponseDto[], ApiError>({
    queryKey: ["users", "for-crm-customer-select", companyUuid],
    queryFn: () => userManagementService.listUsers(companyUuid),
  });

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [leadSource, setLeadSource] = useState("");
  const [communicationPreference, setCommunicationPreference] = useState<string>(
    CrmCommunicationPreference.Email,
  );
  const [relationshipOwnerUserUuid, setRelationshipOwnerUserUuid] = useState("");
  const [salesCustomerUuid, setSalesCustomerUuid] = useState("");
  const [notes, setNotes] = useState("");

  const userByUuid = useMemo(
    () => new Map((usersQuery.data ?? []).map((u) => [u.uuid, u])),
    [usersQuery.data],
  );
  const userOptions = useMemo(
    () =>
      (usersQuery.data ?? []).map((u) => ({
        value: u.uuid,
        label: `${u.firstName} ${u.lastName} (${u.email})`,
      })),
    [usersQuery.data],
  );

  const filtered = useMemo(() => {
    const items = customersQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (c) =>
        c.displayName.toLowerCase().includes(term) ||
        (c.email ?? "").toLowerCase().includes(term) ||
        c.communicationPreference.toLowerCase().includes(term),
    );
  }, [customersQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("displayName", { header: "Account Name" }),
      columnHelper.accessor("email", { header: "Email", cell: (info) => info.getValue() ?? "—" }),
      columnHelper.accessor("communicationPreference", {
        header: "Pref. Channel",
        cell: (info) => info.getValue().replace(/_/g, " "),
      }),
      columnHelper.accessor("relationshipOwnerUserUuid", {
        header: "Relationship Owner",
        cell: (info) => {
          const user = userByUuid.get(info.getValue());
          return user ? `${user.firstName} ${user.lastName}` : info.getValue();
        },
      }),
      columnHelper.accessor("salesCustomerUuid", {
        header: "Sales Customer Link",
        cell: (info) => (info.getValue() ? "Linked" : "—"),
      }),
    ],
    [userByUuid],
  );

  return (
    <div>
      <Toolbar>
        <SearchBox
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search by name, email, or communication preference…"
        />
        <LoadingButton size="sm" isLoading={false} onClick={() => setIsCreateOpen(true)}>
          Add CRM Customer
        </LoadingButton>
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={customersQuery.isLoading}
        isError={customersQuery.isError}
        errorMessage={getCrmErrorMessage(customersQuery.error)}
        emptyIcon={<UsersIcon className="h-6 w-6" />}
        emptyTitle={search ? "No CRM Customers match your search" : "No CRM Customers yet"}
        emptyDescription={
          search
            ? "Try a different search term."
            : "Create a CRM Customer record with an assigned relationship owner (CRC-002)."
        }
        onRowClick={(c) => router.push(`/crm-customers/${c.uuid}`)}
        getRowKey={(c) => c.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Add CRM Customer"
        description="Maintained independently from Sales Customers (CRC-001, CRC-003). Assign a relationship owner (CRC-002)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createCustomer.mutate(
              {
                companyUuid,
                displayName: displayName.trim(),
                email: email.trim() || null,
                phone: phone.trim() || null,
                leadSource: leadSource ? (leadSource as LeadSource) : null,
                communicationPreference: communicationPreference as CrmCommunicationPreference,
                relationshipOwnerUserUuid,
                salesCustomerUuid: salesCustomerUuid.trim() || null,
                notes: notes.trim() || null,
              },
              {
                onSuccess: (created) => {
                  setIsCreateOpen(false);
                  router.push(`/crm-customers/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getCrmErrorMessage(createCustomer.error)} />
          <TextInput
            label="Account Name"
            placeholder="Regional Hardware Store"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />
          <TextInput label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextInput label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Select
            label="Lead Source (optional)"
            placeholder="Select source"
            options={LEAD_SOURCE_OPTIONS}
            value={leadSource}
            onChange={setLeadSource}
          />
          <Select
            label="Communication Preference"
            placeholder="Select preference"
            options={COMMUNICATION_PREF_OPTIONS}
            value={communicationPreference}
            onChange={setCommunicationPreference}
          />
          <Select
            label="Relationship Owner (CRC-002)"
            placeholder="Select owner"
            options={userOptions}
            value={relationshipOwnerUserUuid}
            onChange={setRelationshipOwnerUserUuid}
          />
          <TextInput
            label="Sales Customer UUID (optional cross-ref, CRC-001)"
            placeholder="Optional UUID from Sales → Customers"
            value={salesCustomerUuid}
            onChange={(e) => setSalesCustomerUuid(e.target.value)}
          />
          <TextInput label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <LoadingButton
            type="submit"
            isLoading={createCustomer.isPending}
            disabled={!displayName.trim() || !relationshipOwnerUserUuid}
            loadingLabel="Creating…"
            className="w-full"
          >
            Create CRM Customer
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}

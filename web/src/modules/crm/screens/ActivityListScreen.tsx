"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import {
  ActivityType,
  type ActivityParentType,
  type ActivityResponseDto,
  type UserResponseDto,
} from "@ledgerone/shared-types";
import { CalendarIcon, Drawer, ErrorAlert, LoadingButton, Select, TextInput } from "@ledgerone/ui";
import * as userManagementService from "@/services/user-management.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useActivitiesByCompany, useCreateActivity } from "../hooks/use-activities";
import { useLeadsByCompany } from "../hooks/use-leads";
import { useOpportunitiesByCompany } from "../hooks/use-opportunities";
import { getCrmErrorMessage } from "../utils/crm-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<ActivityResponseDto>();

export const ACTIVITY_TYPE_OPTIONS = [
  { value: ActivityType.Call, label: "Call" },
  { value: ActivityType.Email, label: "Email" },
  { value: ActivityType.Meeting, label: "Meeting" },
  { value: ActivityType.Task, label: "Task" },
];

const PARENT_TYPE_OPTIONS = [
  { value: "OPPORTUNITY", label: "Opportunity" },
  { value: "LEAD", label: "Lead" },
  { value: "CRM_CUSTOMER", label: "CRM Customer (UUID)" },
];

export function ActivityListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Activities"
        description="Log calls, emails, meetings, and tasks tied to a Lead, Opportunity, or CRM Customer (Ch.73, ACT-001, ACT-002)."
      />
      <CompanyContextBar />
      {companyUuid && <ActivitiesTable companyUuid={companyUuid} />}
    </div>
  );
}

function ActivitiesTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const activitiesQuery = useActivitiesByCompany(companyUuid);
  const createActivity = useCreateActivity(companyUuid);
  const leadsQuery = useLeadsByCompany(companyUuid);
  const opportunitiesQuery = useOpportunitiesByCompany(companyUuid);
  const usersQuery = useQuery<UserResponseDto[], ApiError>({
    queryKey: ["users", "for-activity-select", companyUuid],
    queryFn: () => userManagementService.listUsers(companyUuid),
  });

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [parentType, setParentType] = useState<ActivityParentType>("OPPORTUNITY");
  const [leadUuid, setLeadUuid] = useState("");
  const [opportunityUuid, setOpportunityUuid] = useState("");
  const [crmCustomerUuid, setCrmCustomerUuid] = useState("");
  const [activityType, setActivityType] = useState<string>(ActivityType.Call);
  const [subject, setSubject] = useState("");
  const [activityDate, setActivityDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [assignedUserUuid, setAssignedUserUuid] = useState("");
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
  const leadOptions = useMemo(
    () => (leadsQuery.data ?? []).map((l) => ({ value: l.uuid, label: `${l.fullName} (${l.status})` })),
    [leadsQuery.data],
  );
  const opportunityOptions = useMemo(
    () => (opportunitiesQuery.data ?? []).map((o) => ({ value: o.uuid, label: `${o.title} (${o.stage})` })),
    [opportunitiesQuery.data],
  );

  const filtered = useMemo(() => {
    const items = activitiesQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (a) =>
        a.subject.toLowerCase().includes(term) ||
        a.activityType.toLowerCase().includes(term) ||
        a.parentType.toLowerCase().includes(term) ||
        a.status.toLowerCase().includes(term),
    );
  }, [activitiesQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("subject", { header: "Subject" }),
      columnHelper.accessor("activityType", { header: "Type" }),
      columnHelper.accessor("parentType", {
        header: "Related To",
        cell: (info) => info.getValue().replace(/_/g, " "),
      }),
      columnHelper.accessor("activityDate", { header: "Date" }),
      columnHelper.accessor("assignedUserUuid", {
        header: "Assigned To",
        cell: (info) => {
          const user = userByUuid.get(info.getValue());
          return user ? `${user.firstName} ${user.lastName}` : info.getValue();
        },
      }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
    ],
    [userByUuid],
  );

  const hasParent =
    (parentType === "LEAD" && Boolean(leadUuid)) ||
    (parentType === "OPPORTUNITY" && Boolean(opportunityUuid)) ||
    (parentType === "CRM_CUSTOMER" && Boolean(crmCustomerUuid.trim()));

  return (
    <div>
      <Toolbar>
        <SearchBox
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search by subject, type, parent, or status…"
        />
        <LoadingButton size="sm" isLoading={false} onClick={() => setIsCreateOpen(true)}>
          Log Activity
        </LoadingButton>
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={activitiesQuery.isLoading}
        isError={activitiesQuery.isError}
        errorMessage={getCrmErrorMessage(activitiesQuery.error)}
        emptyIcon={<CalendarIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Activities match your search" : "No Activities yet"}
        emptyDescription={
          search
            ? "Try a different search term."
            : "Schedule a follow-up or retroactively log a call, email, meeting, or task."
        }
        onRowClick={(activity) => router.push(`/activities/${activity.uuid}`)}
        getRowKey={(activity) => activity.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Log Activity"
        description="Link to exactly one Lead, Opportunity, or CRM Customer (ACT-001) and assign a responsible user (ACT-002)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createActivity.mutate(
              {
                companyUuid,
                leadUuid: parentType === "LEAD" ? leadUuid : null,
                opportunityUuid: parentType === "OPPORTUNITY" ? opportunityUuid : null,
                crmCustomerUuid: parentType === "CRM_CUSTOMER" ? crmCustomerUuid.trim() : null,
                activityType: activityType as ActivityType,
                subject: subject.trim(),
                activityDate,
                assignedUserUuid,
                notes: notes.trim() || null,
              },
              {
                onSuccess: (created) => {
                  setIsCreateOpen(false);
                  router.push(`/activities/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getCrmErrorMessage(createActivity.error)} />
          <Select
            label="Related Entity Type (ACT-001)"
            placeholder="Select parent type"
            options={PARENT_TYPE_OPTIONS}
            value={parentType}
            onChange={(value) => setParentType(value as ActivityParentType)}
          />
          {parentType === "OPPORTUNITY" && (
            <Select
              label="Opportunity"
              placeholder="Select Opportunity"
              options={opportunityOptions}
              value={opportunityUuid}
              onChange={setOpportunityUuid}
            />
          )}
          {parentType === "LEAD" && (
            <Select
              label="Lead"
              placeholder="Select Lead"
              options={leadOptions}
              value={leadUuid}
              onChange={setLeadUuid}
            />
          )}
          {parentType === "CRM_CUSTOMER" && (
            <TextInput
              label="CRM Customer UUID"
              placeholder="Enter CRM Customer UUID (Ch.74)"
              value={crmCustomerUuid}
              onChange={(e) => setCrmCustomerUuid(e.target.value)}
              required
            />
          )}
          <Select
            label="Activity Type"
            placeholder="Select type"
            options={ACTIVITY_TYPE_OPTIONS}
            value={activityType}
            onChange={setActivityType}
          />
          <TextInput
            label="Subject"
            placeholder="Discovery call with prospect"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
          />
          <TextInput
            label="Activity Date (past dates allowed — Ch.73.12)"
            type="date"
            value={activityDate}
            onChange={(e) => setActivityDate(e.target.value)}
            required
          />
          <Select
            label="Assigned User (ACT-002)"
            placeholder="Select responsible user"
            options={userOptions}
            value={assignedUserUuid}
            onChange={setAssignedUserUuid}
          />
          <TextInput
            label="Notes"
            placeholder="Optional summary or agenda"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={createActivity.isPending}
            disabled={!hasParent || !subject.trim() || !activityDate || !assignedUserUuid}
            loadingLabel="Saving…"
            className="w-full"
          >
            Save Activity
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}

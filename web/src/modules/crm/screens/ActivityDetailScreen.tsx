"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ActivityStatus, ActivityType, type UserResponseDto } from "@ledgerone/shared-types";
import {
  Alert,
  CalendarIcon,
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
import * as userManagementService from "@/services/user-management.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  useActivity,
  useCancelActivity,
  useCompleteActivity,
  useUpdateActivity,
} from "../hooks/use-activities";
import { getCrmErrorMessage } from "../utils/crm-error-messages";
import { ACTIVITY_TYPE_OPTIONS } from "./ActivityListScreen";

export function ActivityDetailScreen() {
  const router = useRouter();
  const params = useParams<{ activityUuid: string }>();
  const activityUuid = params.activityUuid;

  const activityQuery = useActivity(activityUuid);
  const companyUuid = activityQuery.data?.companyUuid ?? "";

  const usersQuery = useQuery<UserResponseDto[], ApiError>({
    queryKey: ["users", "for-activity-detail", companyUuid],
    queryFn: () => userManagementService.listUsers(companyUuid),
    enabled: Boolean(companyUuid),
  });

  const updateActivity = useUpdateActivity(companyUuid, activityUuid);
  const completeActivity = useCompleteActivity(companyUuid, activityUuid);
  const cancelActivity = useCancelActivity(companyUuid, activityUuid);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [activityType, setActivityType] = useState<string>(ActivityType.Call);
  const [subject, setSubject] = useState("");
  const [activityDate, setActivityDate] = useState("");
  const [assignedUserUuid, setAssignedUserUuid] = useState("");
  const [notes, setNotes] = useState("");

  const [isCompleteOpen, setIsCompleteOpen] = useState(false);
  const [outcome, setOutcome] = useState("");
  const [completeNotes, setCompleteNotes] = useState("");

  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [cancelNotes, setCancelNotes] = useState("");

  const activity = activityQuery.data;
  const isScheduled = activity?.status === ActivityStatus.Scheduled;

  const userOptions = useMemo(
    () =>
      (usersQuery.data ?? []).map((u) => ({
        value: u.uuid,
        label: `${u.firstName} ${u.lastName} (${u.email})`,
      })),
    [usersQuery.data],
  );
  const assignedLabel = useMemo(() => {
    const uuid = activity?.assignedUserUuid;
    if (!uuid) return "—";
    const match = (usersQuery.data ?? []).find((u) => u.uuid === uuid);
    return match ? `${match.firstName} ${match.lastName} (${match.email})` : uuid;
  }, [usersQuery.data, activity?.assignedUserUuid]);

  const openEdit = () => {
    if (!activity) return;
    setActivityType(activity.activityType);
    setSubject(activity.subject);
    setActivityDate(activity.activityDate);
    setAssignedUserUuid(activity.assignedUserUuid);
    setNotes(activity.notes ?? "");
    setIsEditOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="Activity"
        description="Interaction details, responsible user (ACT-002), and completion/cancellation state (Ch.73.5)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/activities")}>
            Back to Activities
          </LoadingButton>
        }
      />

      {activityQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {activityQuery.isError && (
        <Alert
          variant="error"
          message={getCrmErrorMessage(activityQuery.error) ?? "Failed to load Activity."}
        />
      )}

      {activity && (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <CalendarIcon className="h-5 w-5" />
                </span>
                <CardTitle>{activity.subject}</CardTitle>
                <StatusBadge status={activity.status} />
              </div>
              {isScheduled && (
                <div className="flex flex-wrap items-center gap-2">
                  <LoadingButton size="sm" variant="secondary" isLoading={false} onClick={openEdit}>
                    Edit
                  </LoadingButton>
                  <LoadingButton
                    size="sm"
                    isLoading={false}
                    onClick={() => {
                      setCompleteNotes(activity.notes ?? "");
                      setIsCompleteOpen(true);
                    }}
                  >
                    Mark Completed
                  </LoadingButton>
                  <LoadingButton
                    size="sm"
                    variant="ghost"
                    isLoading={false}
                    onClick={() => {
                      setCancelNotes(activity.notes ?? "");
                      setIsCancelOpen(true);
                    }}
                  >
                    Cancel Activity
                  </LoadingButton>
                </div>
              )}
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Type" value={activity.activityType} />
                <Field label="Related Entity" value={activity.parentType.replace(/_/g, " ")} />
                <Field label="Activity Date" value={activity.activityDate} />
                <Field label="Assigned User" value={assignedLabel} />
                <Field label="Outcome" value={activity.outcome ?? "—"} />
                <Field label="CRM Customer Ref" value={activity.crmCustomerUuid ?? "—"} />
              </dl>
              {activity.notes && <Field label="Notes" value={activity.notes} />}
            </CardContent>
          </Card>
        </div>
      )}

      <Drawer
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Activity"
        description="Update details for a Scheduled Activity."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            updateActivity.mutate(
              {
                activityType: activityType as ActivityType,
                subject: subject.trim(),
                activityDate,
                assignedUserUuid,
                notes: notes.trim() || null,
              },
              { onSuccess: () => setIsEditOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getCrmErrorMessage(updateActivity.error)} />
          <Select
            label="Type"
            placeholder="Select type"
            options={ACTIVITY_TYPE_OPTIONS}
            value={activityType}
            onChange={setActivityType}
          />
          <TextInput label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} required />
          <TextInput
            label="Activity Date"
            type="date"
            value={activityDate}
            onChange={(e) => setActivityDate(e.target.value)}
            required
          />
          <Select
            label="Assigned User"
            placeholder="Select user"
            options={userOptions}
            value={assignedUserUuid}
            onChange={setAssignedUserUuid}
          />
          <TextInput label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <LoadingButton
            type="submit"
            isLoading={updateActivity.isPending}
            disabled={!subject.trim() || !activityDate || !assignedUserUuid}
            loadingLabel="Saving…"
            className="w-full"
          >
            Save Changes
          </LoadingButton>
        </form>
      </Drawer>

      <Drawer
        isOpen={isCompleteOpen}
        onClose={() => setIsCompleteOpen(false)}
        title="Complete Activity"
        description="Record the interaction outcome and notes (Ch.73.5)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            completeActivity.mutate(
              { outcome: outcome.trim() || null, notes: completeNotes.trim() || null },
              { onSuccess: () => setIsCompleteOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getCrmErrorMessage(completeActivity.error)} />
          <TextInput
            label="Outcome"
            placeholder="e.g., Follow-up meeting scheduled"
            value={outcome}
            onChange={(e) => setOutcome(e.target.value)}
          />
          <TextInput
            label="Notes"
            value={completeNotes}
            onChange={(e) => setCompleteNotes(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={completeActivity.isPending}
            loadingLabel="Completing…"
            className="w-full"
          >
            Confirm Completed
          </LoadingButton>
        </form>
      </Drawer>

      <Drawer
        isOpen={isCancelOpen}
        onClose={() => setIsCancelOpen(false)}
        title="Cancel Activity"
        description="Marks this planned Activity as Cancelled (Ch.73.5)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            cancelActivity.mutate(
              { notes: cancelNotes.trim() || null },
              { onSuccess: () => setIsCancelOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getCrmErrorMessage(cancelActivity.error)} />
          <TextInput
            label="Notes"
            placeholder="Optional cancellation reason"
            value={cancelNotes}
            onChange={(e) => setCancelNotes(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={cancelActivity.isPending}
            loadingLabel="Cancelling…"
            className="w-full"
          >
            Confirm Cancellation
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

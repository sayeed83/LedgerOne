"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  CrmCommunicationPreference,
  type LeadSource,
  type UserResponseDto,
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
import * as userManagementService from "@/services/user-management.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { RelatedActivitiesCard } from "../components/RelatedActivitiesCard";
import {
  useAssignCrmCustomerOwner,
  useCrmCustomer,
  useLinkSalesCustomer,
  useUpdateCrmCustomer,
} from "../hooks/use-crm-customers";
import { getCrmErrorMessage } from "../utils/crm-error-messages";
import { COMMUNICATION_PREF_OPTIONS } from "./CrmCustomerListScreen";
import { LEAD_SOURCE_OPTIONS } from "./LeadListScreen";

export function CrmCustomerDetailScreen() {
  const router = useRouter();
  const params = useParams<{ crmCustomerUuid: string }>();
  const crmCustomerUuid = params.crmCustomerUuid;

  const customerQuery = useCrmCustomer(crmCustomerUuid);
  const companyUuid = customerQuery.data?.companyUuid ?? "";

  const usersQuery = useQuery<UserResponseDto[], ApiError>({
    queryKey: ["users", "for-crm-customer-detail", companyUuid],
    queryFn: () => userManagementService.listUsers(companyUuid),
    enabled: Boolean(companyUuid),
  });

  const updateCustomer = useUpdateCrmCustomer(companyUuid, crmCustomerUuid);
  const assignOwner = useAssignCrmCustomerOwner(companyUuid, crmCustomerUuid);
  const linkSales = useLinkSalesCustomer(companyUuid, crmCustomerUuid);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [leadSource, setLeadSource] = useState("");
  const [communicationPreference, setCommunicationPreference] = useState<string>(
    CrmCommunicationPreference.Email,
  );
  const [notes, setNotes] = useState("");

  const [isOwnerOpen, setIsOwnerOpen] = useState(false);
  const [nextOwnerUuid, setNextOwnerUuid] = useState("");

  const [isLinkOpen, setIsLinkOpen] = useState(false);
  const [salesCustomerUuid, setSalesCustomerUuid] = useState("");

  const customer = customerQuery.data;

  const userOptions = useMemo(
    () =>
      (usersQuery.data ?? []).map((u) => ({
        value: u.uuid,
        label: `${u.firstName} ${u.lastName} (${u.email})`,
      })),
    [usersQuery.data],
  );
  const ownerLabel = useMemo(() => {
    const uuid = customer?.relationshipOwnerUserUuid;
    if (!uuid) return "—";
    const match = (usersQuery.data ?? []).find((u) => u.uuid === uuid);
    return match ? `${match.firstName} ${match.lastName} (${match.email})` : uuid;
  }, [usersQuery.data, customer?.relationshipOwnerUserUuid]);

  const openEdit = () => {
    if (!customer) return;
    setDisplayName(customer.displayName);
    setEmail(customer.email ?? "");
    setPhone(customer.phone ?? "");
    setLeadSource(customer.leadSource ?? "");
    setCommunicationPreference(customer.communicationPreference);
    setNotes(customer.notes ?? "");
    setIsEditOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="CRM Customer"
        description="Relationship ownership (CRC-002) and explicit Sales Customer cross-reference (CRC-001, CRC-003)."
        actions={
          <LoadingButton
            variant="ghost"
            size="sm"
            isLoading={false}
            onClick={() => router.push("/crm-customers")}
          >
            Back to CRM Customers
          </LoadingButton>
        }
      />

      {customerQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {customerQuery.isError && (
        <Alert
          variant="error"
          message={getCrmErrorMessage(customerQuery.error) ?? "Failed to load CRM Customer."}
        />
      )}

      {customer && (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <UsersIcon className="h-5 w-5" />
                </span>
                <CardTitle>{customer.displayName}</CardTitle>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <LoadingButton size="sm" variant="secondary" isLoading={false} onClick={openEdit}>
                  Edit
                </LoadingButton>
                <LoadingButton
                  size="sm"
                  variant="secondary"
                  isLoading={false}
                  onClick={() => {
                    setNextOwnerUuid(customer.relationshipOwnerUserUuid);
                    setIsOwnerOpen(true);
                  }}
                >
                  Reassign Owner
                </LoadingButton>
                <LoadingButton
                  size="sm"
                  isLoading={false}
                  onClick={() => {
                    setSalesCustomerUuid(customer.salesCustomerUuid ?? "");
                    setIsLinkOpen(true);
                  }}
                >
                  Link Sales Customer
                </LoadingButton>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Email" value={customer.email ?? "—"} />
                <Field label="Phone" value={customer.phone ?? "—"} />
                <Field label="Lead Source" value={customer.leadSource ? customer.leadSource.replace(/_/g, " ") : "—"} />
                <Field
                  label="Communication Preference"
                  value={customer.communicationPreference.replace(/_/g, " ")}
                />
                <Field label="Relationship Owner" value={ownerLabel} />
                <Field label="Sales Customer Ref (CRC-001)" value={customer.salesCustomerUuid ?? "Not linked"} />
              </dl>
              {customer.notes && <Field label="Notes" value={customer.notes} />}
            </CardContent>
          </Card>

          <RelatedActivitiesCard companyUuid={customer.companyUuid} crmCustomerUuid={customer.uuid} />
        </div>
      )}

      <Drawer
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit CRM Customer"
        description="Updates CRM relationship data only; Sales-context records are untouched (CRC-003)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            updateCustomer.mutate(
              {
                displayName: displayName.trim(),
                email: email.trim() || null,
                phone: phone.trim() || null,
                leadSource: leadSource ? (leadSource as LeadSource) : null,
                communicationPreference: communicationPreference as CrmCommunicationPreference,
                notes: notes.trim() || null,
              },
              { onSuccess: () => setIsEditOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getCrmErrorMessage(updateCustomer.error)} />
          <TextInput label="Account Name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
          <TextInput label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextInput label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Select
            label="Lead Source"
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
          <TextInput label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <LoadingButton
            type="submit"
            isLoading={updateCustomer.isPending}
            disabled={!displayName.trim()}
            loadingLabel="Saving…"
            className="w-full"
          >
            Save Changes
          </LoadingButton>
        </form>
      </Drawer>

      <Drawer
        isOpen={isOwnerOpen}
        onClose={() => setIsOwnerOpen(false)}
        title="Reassign Relationship Owner"
        description="Requires Sales Manager approval permission (crm.customer.assign_owner, Ch.74.13)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            assignOwner.mutate(
              { relationshipOwnerUserUuid: nextOwnerUuid },
              { onSuccess: () => setIsOwnerOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getCrmErrorMessage(assignOwner.error)} />
          <Select
            label="New Relationship Owner (CRC-002)"
            placeholder="Select user"
            options={userOptions}
            value={nextOwnerUuid}
            onChange={setNextOwnerUuid}
          />
          <LoadingButton
            type="submit"
            isLoading={assignOwner.isPending}
            disabled={!nextOwnerUuid}
            loadingLabel="Reassigning…"
            className="w-full"
          >
            Confirm Reassignment
          </LoadingButton>
        </form>
      </Drawer>

      <Drawer
        isOpen={isLinkOpen}
        onClose={() => setIsLinkOpen(false)}
        title="Link Sales Customer"
        description="Stores an explicit cross-reference only — never merges or modifies Sales records (CRC-001, CRC-003)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            linkSales.mutate(
              { salesCustomerUuid: salesCustomerUuid.trim() || null },
              { onSuccess: () => setIsLinkOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getCrmErrorMessage(linkSales.error)} />
          <TextInput
            label="Sales Customer UUID (leave blank to unlink)"
            placeholder="UUID from Sales → Customers"
            value={salesCustomerUuid}
            onChange={(e) => setSalesCustomerUuid(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={linkSales.isPending}
            loadingLabel="Saving…"
            className="w-full"
          >
            Save Cross-Reference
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

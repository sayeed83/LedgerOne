"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import type { AttachmentResponseDto } from "@ledgerone/shared-types";
import { Drawer, ErrorAlert, LayersIcon, LoadingButton, TextInput } from "@ledgerone/ui";
import * as platformService from "@/services/platform.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { DataTable } from "@/components/data/DataTable";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useCurrentCompany } from "@/hooks/use-current-company";

const columnHelper = createColumnHelper<AttachmentResponseDto>();

export function AttachmentsScreen() {
  const { companyUuid } = useCurrentCompany();
  return (
    <div>
      <PageHeader
        title="Attachments"
        description="Supporting files linked to business records with inherited permission metadata and retention guards (Ch.87, ATC-001–ATC-003)."
      />
      <CompanyContextBar />
      {companyUuid && <AttachmentsTable companyUuid={companyUuid} />}
    </div>
  );
}

function AttachmentsTable({ companyUuid }: { companyUuid: string }) {
  const queryClient = useQueryClient();
  const query = useQuery<AttachmentResponseDto[], ApiError>({
    queryKey: ["platform", "attachments", companyUuid],
    queryFn: () => platformService.listAttachments(companyUuid),
  });

  const [isOpen, setIsOpen] = useState(false);
  const [entityType, setEntityType] = useState("Invoice");
  const [entityUuid, setEntityUuid] = useState("");
  const [fileName, setFileName] = useState("");
  const [mimeType, setMimeType] = useState("application/pdf");
  const [sizeBytes, setSizeBytes] = useState("2048");
  const [requiredPermissionKey, setRequiredPermissionKey] = useState("sales.invoice.view");
  const [retentionUntil, setRetentionUntil] = useState("");

  const createMut = useMutation<AttachmentResponseDto, ApiError, void>({
    mutationFn: () =>
      platformService.createAttachment({
        companyUuid,
        entityType,
        entityUuid,
        fileName,
        mimeType,
        sizeBytes: Number(sizeBytes),
        requiredPermissionKey,
        retentionUntil: retentionUntil ? new Date(retentionUntil).toISOString() : null,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["platform", "attachments", companyUuid] });
      setIsOpen(false);
      setFileName("");
      setEntityUuid("");
    },
  });

  const deleteMut = useMutation<void, ApiError, string>({
    mutationFn: (uuid) => platformService.deleteAttachment(uuid),
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ["platform", "attachments", companyUuid] }),
  });

  const columns = useMemo(
    () => [
      columnHelper.accessor("fileName", { header: "File Name" }),
      columnHelper.accessor("entityType", { header: "Record Type" }),
      columnHelper.accessor("requiredPermissionKey", { header: "Inherited Permission" }),
      columnHelper.accessor("sizeBytes", { header: "Size (B)" }),
      columnHelper.accessor("retentionUntil", {
        header: "Retention Until",
        cell: (i) => (i.getValue() ? new Date(i.getValue()!).toLocaleDateString() : "—"),
      }),
      columnHelper.display({
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <button
            type="button"
            className="text-xs font-medium text-red-600 hover:underline"
            onClick={() => deleteMut.mutate(row.original.uuid)}
          >
            Delete
          </button>
        ),
      }),
    ],
    [deleteMut],
  );

  return (
    <div className="space-y-4">
      {deleteMut.error && <ErrorAlert message={deleteMut.error.message} />}
      <Toolbar>
        <div />
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="rounded-lg bg-primary-500 px-3.5 py-2 text-sm font-medium text-white hover:bg-primary-600"
        >
          Register Attachment
        </button>
      </Toolbar>
      <DataTable
        columns={columns}
        data={query.data ?? []}
        isLoading={query.isLoading}
        isError={query.isError}
        errorMessage={query.error?.message ?? "Failed to load attachments."}
        getRowKey={(r) => r.uuid}
        emptyIcon={<LayersIcon className="h-6 w-6" />}
        emptyTitle="No attachments registered"
        emptyDescription="Register supporting files linked to an Invoice, Vendor, or other business record."
      />
      <Drawer isOpen={isOpen} onClose={() => setIsOpen(false)} title="Register Attachment">
        <div className="space-y-3">
          {createMut.error && <ErrorAlert message={createMut.error.message} />}
          <TextInput label="Record Type (ATC-001)" value={entityType} onChange={(e) => setEntityType(e.target.value)} />
          <TextInput label="Record UUID" value={entityUuid} onChange={(e) => setEntityUuid(e.target.value)} placeholder="UUID of parent record" />
          <TextInput label="File Name" value={fileName} onChange={(e) => setFileName(e.target.value)} placeholder="invoice-signed.pdf" />
          <TextInput label="MIME Type" value={mimeType} onChange={(e) => setMimeType(e.target.value)} />
          <TextInput label="Size (bytes)" value={sizeBytes} onChange={(e) => setSizeBytes(e.target.value)} />
          <TextInput label="Required Permission (ATC-003)" value={requiredPermissionKey} onChange={(e) => setRequiredPermissionKey(e.target.value)} />
          <TextInput label="Retention Until (optional, YYYY-MM-DD)" value={retentionUntil} onChange={(e) => setRetentionUntil(e.target.value)} />
          <LoadingButton isLoading={createMut.isPending} disabled={!entityUuid || !fileName} onClick={() => createMut.mutate()}>
            Save Attachment
          </LoadingButton>
        </div>
      </Drawer>
    </div>
  );
}

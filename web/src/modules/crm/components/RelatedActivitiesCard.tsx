"use client";

import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, LoadingButton } from "@ledgerone/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useActivitiesByCompany } from "../hooks/use-activities";

interface RelatedActivitiesCardProps {
  companyUuid: string;
  leadUuid?: string;
  opportunityUuid?: string;
  crmCustomerUuid?: string;
}

export function RelatedActivitiesCard({
  companyUuid,
  leadUuid,
  opportunityUuid,
  crmCustomerUuid,
}: RelatedActivitiesCardProps) {
  const router = useRouter();
  const activitiesQuery = useActivitiesByCompany(companyUuid || null, {
    leadUuid,
    opportunityUuid,
    crmCustomerUuid,
  });
  const items = activitiesQuery.data ?? [];

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-4">
        <CardTitle>Activities (Ch.73)</CardTitle>
        <LoadingButton
          size="sm"
          variant="secondary"
          isLoading={false}
          onClick={() => router.push("/activities")}
        >
          Manage Activities
        </LoadingButton>
      </CardHeader>
      <CardContent className="pt-4">
        {items.length === 0 ? (
          <p className="text-sm text-ink-muted light:text-light-ink-muted">
            No recorded interactions yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                  <th className="py-2 pr-4">Subject</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((activity) => (
                  <tr
                    key={activity.uuid}
                    onClick={() => router.push(`/activities/${activity.uuid}`)}
                    className="cursor-pointer border-b border-surface-border/60 light:border-light-surface-border/60 last:border-b-0 hover:bg-surface-hover/50"
                  >
                    <td className="py-3 pr-4 font-medium">{activity.subject}</td>
                    <td className="py-3 pr-4">{activity.activityType}</td>
                    <td className="py-3 pr-4">{activity.activityDate}</td>
                    <td className="py-3">
                      <StatusBadge status={activity.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

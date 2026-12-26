"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  NotificationChannel,
  NotificationPreferenceResponseDto,
  NotificationResponseDto,
} from "@ledgerone/shared-types";
import { ErrorAlert } from "@ledgerone/ui";
import * as platformService from "@/services/platform.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";

export function NotificationsScreen() {
  const queryClient = useQueryClient();
  const notifQuery = useQuery<NotificationResponseDto[], ApiError>({
    queryKey: ["platform", "notifications"],
    queryFn: () => platformService.listNotifications(),
  });
  const prefsQuery = useQuery<NotificationPreferenceResponseDto[], ApiError>({
    queryKey: ["platform", "notification-preferences"],
    queryFn: () => platformService.listNotificationPreferences(),
  });

  const markRead = useMutation<NotificationResponseDto, ApiError, string>({
    mutationFn: (uuid) => platformService.markNotificationRead(uuid),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["platform", "notifications"] }),
  });

  const updatePref = useMutation<
    NotificationPreferenceResponseDto,
    ApiError,
    { channel: NotificationChannel; isEnabled: boolean; digestEnabled: boolean }
  >({
    mutationFn: (payload) => platformService.updateNotificationPreference(payload),
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ["platform", "notification-preferences"] }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Inbox and per-channel delivery preferences (Ch.86, NTF-001–NTF-003). SMS automatically redacts financial amounts."
      />
      {(notifQuery.error || prefsQuery.error) && (
        <ErrorAlert message={(notifQuery.error ?? prefsQuery.error)?.message ?? "Error"} />
      )}

      <section className="rounded-lg border border-surface-border light:border-light-surface-border bg-surface-card light:bg-light-surface-card p-5 shadow-sm">
        <h2 className="text-base font-semibold text-ink light:text-light-ink">Channel Preferences</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {(prefsQuery.data ?? []).map((pref) => (
            <div key={pref.channel} className="rounded-md border border-surface-border light:border-light-surface-border p-3">
              <div className="font-medium text-ink light:text-light-ink">{pref.channel}</div>
              <label className="mt-2 flex items-center gap-2 text-sm text-ink light:text-light-ink">
                <input
                  type="checkbox"
                  checked={pref.isEnabled}
                  onChange={(e) =>
                    updatePref.mutate({
                      channel: pref.channel,
                      isEnabled: e.target.checked,
                      digestEnabled: pref.digestEnabled,
                    })
                  }
                />
                Enabled
              </label>
              <label className="mt-1 flex items-center gap-2 text-sm text-ink light:text-light-ink">
                <input
                  type="checkbox"
                  checked={pref.digestEnabled}
                  onChange={(e) =>
                    updatePref.mutate({
                      channel: pref.channel,
                      isEnabled: pref.isEnabled,
                      digestEnabled: e.target.checked,
                    })
                  }
                />
                Digest batching
              </label>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-surface-border light:border-light-surface-border bg-surface-card light:bg-light-surface-card p-5 shadow-sm">
        <h2 className="text-base font-semibold text-ink light:text-light-ink">Recent Notifications</h2>
        <div className="mt-3 divide-y divide-surface-border light:divide-light-surface-border">
          {(notifQuery.data ?? []).map((n) => (
            <div key={n.uuid} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-ink light:text-light-ink">{n.title}</span>
                  <StatusBadge status={n.status} />
                  <span className="rounded bg-white/[0.08] light:bg-slate-100 px-2 py-0.5 text-xs text-ink-muted light:text-light-ink-muted">
                    {n.channel} • {n.severity}
                  </span>
                </div>
                <p className="mt-1 text-sm text-ink-muted light:text-light-ink-muted">{n.message}</p>
              </div>
              {n.status !== "READ" && (
                <button
                  type="button"
                  onClick={() => markRead.mutate(n.uuid)}
                  className="text-xs font-medium text-primary-400 light:text-primary-600 hover:underline"
                >
                  Mark Read
                </button>
              )}
            </div>
          ))}
          {notifQuery.data?.length === 0 && (
            <p className="py-4 text-sm text-ink-faint light:text-light-ink-faint">No notifications yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}

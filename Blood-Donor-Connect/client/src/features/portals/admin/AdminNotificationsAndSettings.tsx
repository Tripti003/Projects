import { useState } from 'react';
import { Bell, Check, Save } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/FormField';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import type { AdminNotification, AdminPlatformSettings } from '@/types/domain';

export function AdminNotificationsPanel({
  notifications,
  onRefresh,
}: {
  notifications: AdminNotification[];
  onRefresh: () => void;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const { pushToast } = useToast();

  const unread = notifications.filter((n) => !n.read).length;

  async function markRead(id: string) {
    setBusyId(id);
    try {
      await networkService.markAdminNotificationRead(id);
      onRefresh();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to mark read', 'error');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Card>
      <CardHeader
        title="Admin Governance Notifications"
        subtitle="Verification queue alerts, account safety actions, and critical trauma escalations"
        action={<Badge tone={unread > 0 ? 'primary' : 'success'}>{unread} unread</Badge>}
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="No governance alerts"
          description="Facility verification requests and compliance alerts appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((note) => (
            <div
              key={note.id}
              className={`rounded-2xl border p-4 ${
                note.read
                  ? 'border-[#E6E9F2] bg-white'
                  : 'border-[#FECDD3] bg-[#FFF1F3]/40'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {!note.read && <span className="h-2 w-2 rounded-full bg-[#C6283D]" />}
                  <p className="font-heading text-sm font-bold text-[#172B4D]">
                    {note.title}
                  </p>
                </div>
                <span className="text-[11px] text-[#667085]">
                  {new Date(note.createdAt).toLocaleString()}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#667085]">{note.message}</p>
              {!note.read && (
                <div className="mt-3 flex justify-end">
                  <Button
                    size="sm"
                    variant="ghost"
                    isLoading={busyId === note.id}
                    leftIcon={<Check className="h-3.5 w-3.5" />}
                    onClick={() => void markRead(note.id)}
                  >
                    Mark as read
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

export function AdminSettingsPanel({
  initialSettings,
  onRefresh,
}: {
  initialSettings: AdminPlatformSettings;
  onRefresh: () => void;
}) {
  const [settings, setSettings] = useState<AdminPlatformSettings>(initialSettings);
  const [saving, setSaving] = useState(false);
  const { pushToast } = useToast();

  async function save() {
    setSaving(true);
    try {
      await networkService.updateAdminSettings(settings);
      pushToast('Platform governance settings updated', 'success');
      onRefresh();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to save settings', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader
        title="Platform Governance Settings"
        subtitle="Configure network-wide security, eligibility guidelines, and emergency routing policies."
      />

      <div className="space-y-4">
        <div className="max-w-xs">
          <Input
            label="Donor Recovery Guideline (Days)"
            type="number"
            min={56}
            max={180}
            value={settings.donorEligibilityDays}
            onChange={(e) =>
              setSettings((prev) => ({
                ...prev,
                donorEligibilityDays: Number(e.target.value),
              }))
            }
            hint="Default ~90 days; final clearance always requires blood-bank medical approval."
          />
        </div>

        {(
          [
            {
              key: 'requireOtpVerification',
              title: 'Require 6-Digit OTP Verification',
              desc: 'Mandate email/OTP verification for every newly registered Donor, Patient, Hospital, and Blood Bank account.',
            },
            {
              key: 'autoAlertCriticalRequests',
              title: 'Auto-Escalate Critical Trauma Requests',
              desc: 'Automatically prioritize critical-urgency orders across regional blood banks and compatible donors.',
            },
            {
              key: 'maintenanceMode',
              title: 'Read-Only Maintenance Banner',
              desc: 'Display a platform maintenance banner during scheduled database upgrades.',
            },
          ] as const
        ).map((item) => {
          const enabled = settings[item.key];
          return (
            <div
              key={item.key}
              className="flex items-center justify-between gap-4 rounded-2xl border border-[#E6E9F2] p-4"
            >
              <div>
                <p className="font-heading text-sm font-bold text-[#172B4D]">{item.title}</p>
                <p className="mt-0.5 text-xs text-[#667085]">{item.desc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={enabled}
                onClick={() =>
                  setSettings((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                }
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  enabled ? 'bg-[#21966B]' : 'bg-[#CBD5E1]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                    enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          );
        })}

        <div className="flex justify-end border-t border-[#F2F4F7] pt-4">
          <Button isLoading={saving} leftIcon={<Save className="h-4 w-4" />} onClick={() => void save()}>
            Save Governance Settings
          </Button>
        </div>
      </div>
    </Card>
  );
}

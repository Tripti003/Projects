import { useState } from 'react';
import { Save } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import type { DonorSettings } from '@/types/domain';

interface DonorSettingsPanelProps {
  initialSettings: DonorSettings;
  onRefresh: () => void;
}

const SETTING_OPTIONS: Array<{
  key: keyof DonorSettings;
  title: string;
  description: string;
}> = [
  {
    key: 'urgentAlerts',
    title: 'Emergency Blood Match Alerts',
    description: 'Receive immediate notifications when a nearby hospital needs your compatible blood group.',
  },
  {
    key: 'emailDigest',
    title: 'Weekly Network Summary Email',
    description: 'Get a weekly digest of regional inventory needs and cleared donation updates.',
  },
  {
    key: 'smsAlerts',
    title: 'SMS Critical Trauma Alerts',
    description: 'Receive SMS notifications for critical-urgency O- or exact-match trauma orders.',
  },
  {
    key: 'eligibilityReminders',
    title: '90-Day Recovery Window Reminders',
    description: 'Notify when your post-donation waiting period ends and you may schedule a screening.',
  },
];

export function DonorSettingsPanel({
  initialSettings,
  onRefresh,
}: DonorSettingsPanelProps) {
  const [settings, setSettings] = useState<DonorSettings>(initialSettings);
  const [saving, setSaving] = useState(false);
  const { pushToast } = useToast();

  function toggle(key: keyof DonorSettings) {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function saveSettings() {
    setSaving(true);
    try {
      await networkService.updateMyDonorSettings(settings);
      pushToast('Notification preferences saved', 'success');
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
        title="Notification &amp; Privacy Settings"
        subtitle="Control how hospitals and regional blood banks notify you."
      />

      <div className="space-y-3">
        {SETTING_OPTIONS.map((opt) => {
          const enabled = settings[opt.key];
          return (
            <div
              key={opt.key}
              className="flex items-center justify-between gap-4 rounded-2xl border border-[#E6E9F2] p-4"
            >
              <div>
                <p className="font-heading text-sm font-bold text-[#172B4D]">
                  {opt.title}
                </p>
                <p className="mt-0.5 text-xs text-[#667085]">{opt.description}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={enabled}
                onClick={() => toggle(opt.key)}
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
      </div>

      <div className="mt-5 flex justify-end border-t border-[#F2F4F7] pt-4">
        <Button
          isLoading={saving}
          leftIcon={<Save className="h-4 w-4" />}
          onClick={() => void saveSettings()}
        >
          Save Preferences
        </Button>
      </div>
    </Card>
  );
}

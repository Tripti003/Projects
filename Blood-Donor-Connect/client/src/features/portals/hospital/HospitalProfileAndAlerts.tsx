import { useState, type FormEvent } from 'react';
import { Bell, Check, Info, Save, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/FormField';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import type { Hospital, HospitalNotification } from '@/types/domain';

export function HospitalNotificationsPanel({
  notifications,
  onRefresh,
}: {
  notifications: HospitalNotification[];
  onRefresh: () => void;
}) {
  const [markingId, setMarkingId] = useState<string | null>(null);
  const { pushToast } = useToast();

  const unreadCount = notifications.filter((n) => !n.read).length;

  async function markRead(id: string) {
    setMarkingId(id);
    try {
      await networkService.markHospitalNotificationRead(id);
      onRefresh();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to mark notification read', 'error');
    } finally {
      setMarkingId(null);
    }
  }

  return (
    <Card>
      <CardHeader
        title="Hospital Notifications"
        subtitle="Donor response pledges, blood bank cold-chain dispatches, and admin verification notices."
        action={
          <Badge tone={unreadCount > 0 ? 'primary' : 'success'}>
            {unreadCount} unread
          </Badge>
        }
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="No notifications"
          description="Alerts about donor matches and incoming units will appear here."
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
              <p className="mt-1.5 text-xs leading-relaxed text-[#667085]">
                {note.message}
              </p>
              {!note.read && (
                <div className="mt-3 flex justify-end">
                  <Button
                    size="sm"
                    variant="ghost"
                    isLoading={markingId === note.id}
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

export function HospitalProfilePanel({
  hospital,
  onRefresh,
}: {
  hospital: Hospital;
  onRefresh: () => void;
}) {
  const [name, setName] = useState(hospital.name);
  const [emergencyPhone, setEmergencyPhone] = useState(hospital.emergencyPhone);
  const [address, setAddress] = useState(hospital.address);
  const [city, setCity] = useState(hospital.city);
  const [accreditation, setAccreditation] = useState(hospital.accreditation);
  const [activeBeds, setActiveBeds] = useState(hospital.activeBeds);
  const [saving, setSaving] = useState(false);

  const { pushToast } = useToast();

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await networkService.updateMyHospitalProfile({
        name: name.trim(),
        emergencyPhone: emergencyPhone.trim(),
        address: address.trim(),
        city: city.trim(),
        accreditation: accreditation.trim(),
        activeBeds,
      });
      pushToast('Hospital profile updated', 'success');
      onRefresh();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to save hospital profile', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader
        title="Hospital Facility Profile"
        subtitle={`Facility Code: ${hospital.code}`}
        action={
          <Badge tone={hospital.verified ? 'success' : 'warning'}>
            {hospital.verified ? (
              <ShieldCheck className="h-3.5 w-3.5" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5" />
            )}
            {hospital.verified ? 'Admin Verified' : 'Pending Admin Verification'}
          </Badge>
        }
      />

      <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-[#F7F8FC] p-3.5 text-xs text-[#667085]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#172B4D]" />
        <span>
          Hospital verification status is strictly governed and approved by Blood Donor Connect
          Administrators after license and accreditation review.
        </span>
      </div>

      <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Hospital Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label="Emergency Blood Desk Phone"
            value={emergencyPhone}
            onChange={(e) => setEmergencyPhone(e.target.value)}
            required
          />
        </div>

        <Input
          label="Hospital Street Address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          required
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            required
          />
          <Input
            label="Accreditation / License"
            value={accreditation}
            onChange={(e) => setAccreditation(e.target.value)}
            required
          />
          <Input
            label="Active Beds"
            type="number"
            min={1}
            max={5000}
            value={activeBeds}
            onChange={(e) => setActiveBeds(Number(e.target.value))}
            required
          />
        </div>

        <div className="flex justify-end border-t border-[#F2F4F7] pt-4">
          <Button type="submit" isLoading={saving} leftIcon={<Save className="h-4 w-4" />}>
            Save Facility Details
          </Button>
        </div>
      </form>
    </Card>
  );
}

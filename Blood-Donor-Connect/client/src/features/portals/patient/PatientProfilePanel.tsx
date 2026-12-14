import { useState, type FormEvent } from 'react';
import { Save, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/FormField';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import type { PatientDashboardData } from '@/types/domain';

interface PatientProfilePanelProps {
  profile: PatientDashboardData['profile'];
  onRefresh: () => void;
}

export function PatientProfilePanel({ profile, onRefresh }: PatientProfilePanelProps) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [phone, setPhone] = useState(profile.phone);
  const [location, setLocation] = useState(profile.location);
  const [city, setCity] = useState(profile.city);
  const [saving, setSaving] = useState(false);

  const { pushToast } = useToast();

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await networkService.updateMyPatientProfile({
        fullName: fullName.trim(),
        phone: phone.trim(),
        location: location.trim(),
        city: city.trim(),
      });
      pushToast('Patient profile updated', 'success');
      onRefresh();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to save profile', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader
        title="Patient / Requester Profile"
        subtitle="Maintain accurate emergency contact details for hospital & blood bank coordination."
        action={
          <Badge tone={profile.verified ? 'success' : 'warning'}>
            <ShieldCheck className="h-3.5 w-3.5" />
            {profile.verified ? 'Verified Account' : 'Pending Verification'}
          </Badge>
        }
      />

      <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <Input
            label="Email Address"
            value={profile.email}
            disabled
            hint="Verified sign-in email"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Contact Phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
          <Input
            label="Primary Location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            required
          />
          <Input
            label="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            required
          />
        </div>

        <div className="flex justify-end border-t border-[#F2F4F7] pt-4">
          <Button type="submit" isLoading={saving} leftIcon={<Save className="h-4 w-4" />}>
            Save Profile
          </Button>
        </div>
      </form>
    </Card>
  );
}

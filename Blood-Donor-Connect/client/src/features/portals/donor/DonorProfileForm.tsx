import { useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/FormField';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import {
  ALL_BLOOD_GROUPS,
  type BloodGroup,
  type DonorAvailability,
  type DonorDashboardData,
} from '@/types/domain';

interface DonorProfileFormProps {
  dashboard: DonorDashboardData;
  onRefresh: () => void;
}

export function DonorProfileForm({ dashboard, onRefresh }: DonorProfileFormProps) {
  const { profile } = dashboard;
  const [fullName, setFullName] = useState(profile.fullName);
  const [phone, setPhone] = useState(dashboard.phone);
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>(profile.bloodGroup);
  const [dateOfBirth, setDateOfBirth] = useState(profile.dateOfBirth ?? '');
  const [gender, setGender] = useState(profile.gender ?? '');
  const [address, setAddress] = useState(profile.address ?? '');
  const [city, setCity] = useState(profile.city);
  const [pinCode, setPinCode] = useState(profile.pinCode ?? '');
  const [neighborhood, setNeighborhood] = useState(profile.neighborhood);
  const [availability, setAvailability] = useState<DonorAvailability>(profile.availability);
  const [saving, setSaving] = useState(false);

  const { pushToast } = useToast();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await networkService.updateMyDonorProfile({
        fullName: fullName.trim(),
        phone: phone.trim(),
        bloodGroup,
        dateOfBirth: dateOfBirth || undefined,
        gender: gender || undefined,
        address: address.trim(),
        city: city.trim(),
        pinCode: pinCode.trim(),
        neighborhood: neighborhood.trim(),
        availability,
      });
      pushToast('Donor profile updated successfully', 'success');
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
        title="My Donor Profile"
        subtitle="Keep your blood group, contact details, and address up to date for accurate matching."
      />

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <Input
            label="Email Address"
            value={dashboard.email}
            disabled
            hint="Verified account email"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Phone Number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
          <Select
            label="Blood Group"
            value={bloodGroup}
            onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
          >
            {ALL_BLOOD_GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </Select>
          <Select
            label="Availability Status"
            value={availability}
            onChange={(e) => setAvailability(e.target.value as DonorAvailability)}
          >
            <option value="available">Available</option>
            <option value="unavailable">Unavailable</option>
            <option value="cooldown">Cooldown</option>
          </Select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Date of Birth"
            type="date"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
          />
          <Select
            label="Gender (Optional)"
            value={gender}
            onChange={(e) => setGender(e.target.value)}
          >
            <option value="">Prefer not to say</option>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
            <option value="Non-binary">Non-binary</option>
          </Select>
        </div>

        <Input
          label="Street Address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="240 Newbury Street"
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Neighborhood"
            value={neighborhood}
            onChange={(e) => setNeighborhood(e.target.value)}
          />
          <Input
            label="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            required
          />
          <Input
            label="PIN / Postal Code"
            value={pinCode}
            onChange={(e) => setPinCode(e.target.value)}
          />
        </div>

        <div className="flex justify-end border-t border-[#F2F4F7] pt-4">
          <Button type="submit" isLoading={saving} leftIcon={<Save className="h-4 w-4" />}>
            Save Profile Changes
          </Button>
        </div>
      </form>
    </Card>
  );
}

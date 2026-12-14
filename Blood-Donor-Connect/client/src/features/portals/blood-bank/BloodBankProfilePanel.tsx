import { useState, type FormEvent } from 'react';
import { Save, Thermometer } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/FormField';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import type { BloodBank } from '@/types/domain';

interface BloodBankProfilePanelProps {
  bloodBank: BloodBank;
  onRefresh: () => void;
}

export function BloodBankProfilePanel({
  bloodBank,
  onRefresh,
}: BloodBankProfilePanelProps) {
  const [name, setName] = useState(bloodBank.name);
  const [contactPhone, setContactPhone] = useState(bloodBank.contactPhone);
  const [address, setAddress] = useState(bloodBank.address);
  const [city, setCity] = useState(bloodBank.city);
  const [operatingHours, setOperatingHours] = useState(bloodBank.operatingHours);
  const [temperatureCelsius, setTemperatureCelsius] = useState(bloodBank.temperatureCelsius);
  const [coldChainStatus, setColdChainStatus] = useState(bloodBank.coldChainStatus);
  const [saving, setSaving] = useState(false);

  const { pushToast } = useToast();

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await networkService.updateMyBloodBankProfile({
        name: name.trim(),
        contactPhone: contactPhone.trim(),
        address: address.trim(),
        city: city.trim(),
        operatingHours: operatingHours.trim(),
        temperatureCelsius,
        coldChainStatus,
      });
      pushToast('Blood bank profile & telemetry saved', 'success');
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
        title="Blood Bank Facility Profile"
        subtitle={`Registration Code: ${bloodBank.code} · Storage Capacity: ${bloodBank.capacityUnits.toLocaleString()} units`}
        action={
          <Badge tone={coldChainStatus === 'optimal' ? 'success' : 'warning'}>
            <Thermometer className="h-3.5 w-3.5" />
            {temperatureCelsius}°C {coldChainStatus}
          </Badge>
        }
      />

      <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Blood Bank Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label="Dispatch Contact Phone"
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            required
          />
        </div>

        <Input
          label="Facility Address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          required
        />

        <div className="grid gap-4 sm:grid-cols-4">
          <Input
            label="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            required
          />
          <Input
            label="Operating Hours"
            value={operatingHours}
            onChange={(e) => setOperatingHours(e.target.value)}
            required
          />
          <Input
            label="Cold-Chain Temp (°C)"
            type="number"
            step="0.1"
            value={temperatureCelsius}
            onChange={(e) => setTemperatureCelsius(Number(e.target.value))}
            required
          />
          <Select
            label="Cold-Chain Status"
            value={coldChainStatus}
            onChange={(e) =>
              setColdChainStatus(e.target.value as 'optimal' | 'attention')
            }
          >
            <option value="optimal">Optimal (2°C–6°C)</option>
            <option value="attention">Needs Attention</option>
          </Select>
        </div>

        <div className="flex justify-end border-t border-[#F2F4F7] pt-4">
          <Button type="submit" isLoading={saving} leftIcon={<Save className="h-4 w-4" />}>
            Save Facility Profile
          </Button>
        </div>
      </form>
    </Card>
  );
}

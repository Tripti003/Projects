import { useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, PackagePlus } from 'lucide-react';
import { Badge, BloodGroupBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/FormField';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import {
  ALL_BLOOD_GROUPS,
  type BloodGroup,
  type DonationRecord,
  type DonorProfile,
} from '@/types/domain';

interface BloodBankDonationsPanelProps {
  bloodBankId: string;
  donors: DonorProfile[];
  donations: DonationRecord[];
  mode: 'manage' | 'records';
  onRefresh: () => void;
}

export function BloodBankDonationsPanel({
  bloodBankId,
  donors,
  donations,
  mode,
  onRefresh,
}: BloodBankDonationsPanelProps) {
  const today = new Date().toISOString().slice(0, 10);
  const defaultExpiry = new Date(Date.now() + 42 * 86400_000).toISOString().slice(0, 10);

  const [donorId, setDonorId] = useState(donors[0]?.id ?? '');
  const [donorName, setDonorName] = useState(donors[0]?.fullName ?? '');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>(donors[0]?.bloodGroup ?? 'O-');
  const [units, setUnits] = useState(1);
  const [collectionDate, setCollectionDate] = useState(today);
  const [expiryDate, setExpiryDate] = useState(defaultExpiry);
  const [screeningStatus, setScreeningStatus] = useState<'cleared' | 'pending'>('cleared');
  const [submitting, setSubmitting] = useState(false);

  const { pushToast } = useToast();

  function handleSelectDonor(nextId: string) {
    setDonorId(nextId);
    const match = donors.find((d) => d.id === nextId);
    if (match) {
      setDonorName(match.fullName);
      setBloodGroup(match.bloodGroup);
    }
  }

  async function handleRecordDonation(e: FormEvent) {
    e.preventDefault();
    if (!donorName.trim()) {
      pushToast('Please specify a donor name', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await networkService.recordBankDonation({
        bloodBankId,
        donorId: donorId || undefined,
        donorName: donorName.trim(),
        bloodGroup,
        units,
        collectionDate,
        expiryDate,
        screeningStatus,
      });
      pushToast(
        screeningStatus === 'cleared'
          ? `Recorded cleared ${bloodGroup} donation and added batch to inventory`
          : `Recorded pending ${bloodGroup} donation for lab screening`,
        'success'
      );
      onRefresh();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to record donation', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {mode === 'manage' && (
        <Card>
          <CardHeader
            title="Record Blood Donation"
            subtitle="Cleared donations automatically create a tracked inventory batch and update activity history."
          />

          <form onSubmit={(e) => void handleRecordDonation(e)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Select
                label="Registered Donor (Optional)"
                value={donorId}
                onChange={(e) => handleSelectDonor(e.target.value)}
              >
                <option value="">Walk-in / Custom Donor</option>
                {donors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName} ({d.bloodGroup})
                  </option>
                ))}
              </Select>

              <Input
                label="Donor Full Name"
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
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
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <Input
                label="Units Collected"
                type="number"
                min={1}
                max={4}
                value={units}
                onChange={(e) => setUnits(Number(e.target.value))}
                required
              />
              <Input
                label="Collection Date"
                type="date"
                value={collectionDate}
                onChange={(e) => setCollectionDate(e.target.value)}
                required
              />
              <Input
                label="Expiry Date"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                required
              />
              <Select
                label="Lab Screening Status"
                value={screeningStatus}
                onChange={(e) => setScreeningStatus(e.target.value as 'cleared' | 'pending')}
              >
                <option value="cleared">Cleared (Add to Stock)</option>
                <option value="pending">Pending Lab Check</option>
              </Select>
            </div>

            <div className="flex justify-end border-t border-[#F2F4F7] pt-4">
              <Button
                type="submit"
                isLoading={submitting}
                leftIcon={<PackagePlus className="h-4 w-4" />}
              >
                Record Donation
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card>
        <CardHeader
          title="Donation Records"
          subtitle="All screened and pending donor collections at this facility"
          action={<Badge tone="navy">{donations.length} records</Badge>}
        />

        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E6E9F2] text-xs font-bold uppercase tracking-wider text-[#667085]">
                <th className="py-3 pr-4">Record ID</th>
                <th className="py-3 pr-4">Donor</th>
                <th className="py-3 pr-4">Blood Group</th>
                <th className="py-3 pr-4">Units</th>
                <th className="py-3 pr-4">Collection Date</th>
                <th className="py-3">Screening Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F4F7]">
              {donations.map((d) => (
                <tr key={d.id} className="transition hover:bg-[#F7F8FC]/60">
                  <td className="py-3 pr-4 font-heading text-xs font-bold text-[#172B4D]">
                    {d.id}
                  </td>
                  <td className="py-3 pr-4 text-xs font-semibold text-[#172B4D]">
                    {d.donorName}
                  </td>
                  <td className="py-3 pr-4">
                    <BloodGroupBadge group={d.bloodGroup} size="sm" />
                  </td>
                  <td className="py-3 pr-4 text-xs text-[#667085]">{d.units} unit</td>
                  <td className="py-3 pr-4 text-xs text-[#667085]">
                    {new Date(d.donatedAt).toLocaleDateString()}
                  </td>
                  <td className="py-3">
                    <Badge tone={d.screeningStatus === 'cleared' ? 'success' : 'warning'}>
                      {d.screeningStatus === 'cleared' ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      {d.screeningStatus}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Lock, MapPin, Search, Send, ShieldCheck } from 'lucide-react';
import { Badge, BloodGroupBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState, Skeleton } from '@/components/ui/EmptyState';
import { Input, Select } from '@/components/ui/FormField';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import {
  ALL_BLOOD_GROUPS,
  type BloodRequest,
  type SafeDonorSearchItem,
} from '@/types/domain';

interface PatientDonorSearchPanelProps {
  activeRequests: BloodRequest[];
  onCoordinated: () => void;
}

export function PatientDonorSearchPanel({
  activeRequests,
  onCoordinated,
}: PatientDonorSearchPanelProps) {
  const [donors, setDonors] = useState<SafeDonorSearchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [bloodGroup, setBloodGroup] = useState('');
  const [city, setCity] = useState('');
  const [availability, setAvailability] = useState('');
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [sentIds, setSentIds] = useState<Record<string, boolean>>({});

  const { pushToast } = useToast();

  const loadDonors = useCallback(async () => {
    setLoading(true);
    try {
      const list = await networkService.searchSafeDonors({
        bloodGroup: bloodGroup || undefined,
        city: city.trim() || undefined,
        availability: availability || undefined,
      });
      setDonors(list);
    } finally {
      setLoading(false);
    }
  }, [bloodGroup, city, availability]);

  useEffect(() => {
    void loadDonors();
  }, [loadDonors]);

  async function requestCoordination(donor: SafeDonorSearchItem) {
    setSendingId(donor.id);
    try {
      const latestReq = activeRequests[0];
      const res = await networkService.coordinateWithDonor({
        donorId: donor.id,
        requestId: latestReq?.id,
      });
      setSentIds((prev) => ({ ...prev, [donor.id]: true }));
      pushToast(res.message, 'success');
      onCoordinated();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to route coordination alert', 'error');
    } finally {
      setSendingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title="Find Verified Blood Donors"
          subtitle="Search compatible donors by blood group, location, and availability."
          action={
            <Badge tone="navy">
              <Lock className="h-3 w-3" />
              Privacy Protected
            </Badge>
          }
        />

        <div className="grid gap-3 sm:grid-cols-4">
          <Select
            label="Blood Group"
            value={bloodGroup}
            onChange={(e) => setBloodGroup(e.target.value)}
          >
            <option value="">All Blood Groups</option>
            {ALL_BLOOD_GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </Select>

          <Input
            label="Location (City)"
            placeholder="e.g., Boston, Cambridge"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />

          <Select
            label="Availability"
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="available">Available</option>
            <option value="cooldown">Cooldown</option>
            <option value="unavailable">Unavailable</option>
          </Select>

          <div className="flex items-end">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                setBloodGroup('');
                setCity('');
                setAvailability('');
              }}
            >
              Clear Filters
            </Button>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#FFFBEB] p-3 text-xs text-[#92400E]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Private donor details (personal phone, street address, DOB) are hidden for safety.
            Actual blood compatibility and transfusion decisions must be verified by medical professionals.
          </span>
        </div>
      </Card>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-48" />
          ))}
        </div>
      ) : donors.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="No matching donors found"
          description="Try widening your blood group or location filter, or check verified blood banks."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {donors.map((donor) => {
            const alreadySent = Boolean(sentIds[donor.id]);
            return (
              <Card key={donor.id} hoverable className="flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <BloodGroupBadge group={donor.bloodGroup} size="lg" />
                      <div>
                        <p className="font-heading text-base font-bold text-[#172B4D]">
                          {donor.displayName}
                        </p>
                        <p className="flex items-center gap-1 text-xs text-[#667085]">
                          <MapPin className="h-3.5 w-3.5 text-[#C6283D]" />
                          {donor.neighborhood}, {donor.city}
                        </p>
                      </div>
                    </div>
                    <Badge tone={donor.availability === 'available' ? 'success' : 'warning'}>
                      {donor.availability}
                    </Badge>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-[#F2F4F7] pt-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#667085]">Verification</span>
                      <Badge tone={donor.verified ? 'success' : 'neutral'}>
                        <CheckCircle2 className="h-3 w-3" />
                        {donor.verified ? 'Verified Donor' : 'Pending'}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#667085]">Est. Response</span>
                      <span className="font-semibold text-[#172B4D]">
                        ~{donor.responseTimeMinutes} mins
                      </span>
                    </div>
                    <p className="rounded-lg bg-[#F7F8FC] p-2 text-[11px] text-[#667085]">
                      {donor.coordinationNote}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  {alreadySent ? (
                    <Badge tone="success" className="w-full justify-center py-2">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Coordination Alert Sent
                    </Badge>
                  ) : (
                    <Button
                      size="sm"
                      className="w-full"
                      variant={donor.availability === 'available' ? 'primary' : 'outline'}
                      disabled={donor.availability !== 'available' || sendingId === donor.id}
                      isLoading={sendingId === donor.id}
                      leftIcon={<Send className="h-3.5 w-3.5" />}
                      onClick={() => void requestCoordination(donor)}
                    >
                      {donor.availability === 'available'
                        ? 'Request Coordination'
                        : 'Currently Unavailable'}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

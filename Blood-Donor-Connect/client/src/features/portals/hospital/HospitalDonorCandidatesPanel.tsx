import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, MapPin, Navigation, Send, Sparkles } from 'lucide-react';
import { Badge, BloodGroupBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState, Skeleton } from '@/components/ui/EmptyState';
import { Input, Select } from '@/components/ui/FormField';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import {
  ALL_BLOOD_GROUPS,
  type BloodGroup,
  type BloodRequest,
  type HospitalCompatibleDonorCandidate,
} from '@/types/domain';

interface HospitalDonorCandidatesPanelProps {
  activeRequests: BloodRequest[];
  onAlertSent: () => void;
}

export function HospitalDonorCandidatesPanel({
  activeRequests,
  onAlertSent,
}: HospitalDonorCandidatesPanelProps) {
  const [recipientGroup, setRecipientGroup] = useState<BloodGroup>(
    activeRequests[0]?.bloodGroup ?? 'O-'
  );
  const [city, setCity] = useState('');
  const [availability, setAvailability] = useState('available');
  const [compatibleGroups, setCompatibleGroups] = useState<BloodGroup[]>([]);
  const [candidates, setCandidates] = useState<HospitalCompatibleDonorCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [alertingId, setAlertingId] = useState<string | null>(null);
  const [alertedIds, setAlertedIds] = useState<Record<string, boolean>>({});

  const { pushToast } = useToast();

  const searchCandidates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await networkService.findHospitalCompatibleDonors(recipientGroup, {
        city: city.trim() || undefined,
        availability: availability || undefined,
      });
      setCompatibleGroups(res.compatibleGroups);
      setCandidates(res.candidates);
    } finally {
      setLoading(false);
    }
  }, [recipientGroup, city, availability]);

  useEffect(() => {
    void searchCandidates();
  }, [searchCandidates]);

  async function sendAlert(candidate: HospitalCompatibleDonorCandidate) {
    setAlertingId(candidate.id);
    try {
      const linkedReq = activeRequests.find((r) => r.bloodGroup === recipientGroup) ?? activeRequests[0];
      const res = await networkService.alertHospitalCompatibleDonor({
        donorId: candidate.id,
        requestId: linkedReq?.id,
      });
      setAlertedIds((prev) => ({ ...prev, [candidate.id]: true }));
      pushToast(res.message, 'success');
      onAlertSent();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to send donor alert', 'error');
    } finally {
      setAlertingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title="Search Compatible Donor Candidates"
          subtitle="ABO/Rh compatible donors ranked by estimated response time and proximity."
          action={
            <Badge tone="navy">
              <Sparkles className="h-3 w-3 text-[#C6283D]" />
              Compatible: {compatibleGroups.join(', ')}
            </Badge>
          }
        />

        <div className="grid gap-3 sm:grid-cols-3">
          <Select
            label="Recipient Blood Group"
            value={recipientGroup}
            onChange={(e) => setRecipientGroup(e.target.value as BloodGroup)}
          >
            {ALL_BLOOD_GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </Select>

          <Input
            label="Filter City"
            placeholder="e.g., Boston, Cambridge"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />

          <Select
            label="Donor Availability"
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="available">Available</option>
            <option value="cooldown">Cooldown</option>
            <option value="unavailable">Unavailable</option>
          </Select>
        </div>
      </Card>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
      ) : candidates.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-6 w-6" />}
          title="No compatible candidates match filters"
          description="Try widening availability or city filters, or check nearby blood bank stock."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {candidates.map((c) => {
            const alerted = Boolean(alertedIds[c.id]);
            return (
              <Card key={c.id} hoverable className="flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <BloodGroupBadge group={c.bloodGroup} size="lg" />
                      <div>
                        <p className="font-heading text-base font-bold text-[#172B4D]">
                          {c.displayName}
                        </p>
                        <p className="flex items-center gap-1 text-xs text-[#667085]">
                          <MapPin className="h-3.5 w-3.5 text-[#C6283D]" />
                          {c.neighborhood}, {c.city}
                        </p>
                      </div>
                    </div>
                    <Badge tone={c.availability === 'available' ? 'success' : 'warning'}>
                      {c.availability}
                    </Badge>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-3 border-t border-[#F2F4F7] pt-3 text-xs text-[#667085]">
                    <span>ETA: ~{c.responseTimeMinutes} min</span>
                    {typeof c.distanceKm === 'number' && (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#21966B]">
                        <Navigation className="h-3 w-3" />
                        {c.distanceKm} km
                      </span>
                    )}
                    <span>
                      {c.verifiedHealthClearance ? 'Health Cleared' : 'Screening Needed'}
                    </span>
                  </div>
                </div>

                <div className="mt-4">
                  {alerted ? (
                    <Badge tone="success" className="w-full justify-center py-2">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Urgent Alert Sent
                    </Badge>
                  ) : (
                    <Button
                      size="sm"
                      className="w-full"
                      disabled={c.availability !== 'available' || alertingId === c.id}
                      isLoading={alertingId === c.id}
                      leftIcon={<Send className="h-3.5 w-3.5" />}
                      onClick={() => void sendAlert(c)}
                    >
                      Send Urgent Alert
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

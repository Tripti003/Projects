import { useState } from 'react';
import { CheckCircle2, MapPin, Navigation, Send } from 'lucide-react';
import { Badge, BloodGroupBadge, UrgencyBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Textarea } from '@/components/ui/FormField';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import type { NearbyBloodRequestItem } from '@/types/domain';

interface DonorRequestsPanelProps {
  requests: NearbyBloodRequestItem[];
  onRefresh: () => void;
}

export function DonorRequestsPanel({ requests, onRefresh }: DonorRequestsPanelProps) {
  const [selectedRequest, setSelectedRequest] = useState<NearbyBloodRequestItem | null>(null);
  const [responseNote, setResponseNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { pushToast } = useToast();

  async function submitResponse() {
    if (!selectedRequest) return;
    setSubmitting(true);
    try {
      await networkService.respondToBloodRequest(selectedRequest.id, responseNote);
      pushToast(`Response sent for ${selectedRequest.code}`, 'success');
      setSelectedRequest(null);
      setResponseNote('');
      onRefresh();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to send response', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Card>
        <CardHeader
          title="Nearby Blood Requests"
          subtitle="Active patient and hospital requests matched to network priorities"
          action={<Badge tone="navy">{requests.length} active</Badge>}
        />

        {requests.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="h-6 w-6" />}
            title="No open blood requests right now"
            description="You will be alerted when a hospital or patient near you needs a compatible donation."
          />
        ) : (
          <div className="space-y-3">
            {requests.map((req) => {
              const remainingUnits = Math.max(1, req.unitsNeeded - req.unitsFulfilled);
              return (
                <div
                  key={req.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E6E9F2] p-4 transition hover:border-[#D0D5DD] sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3.5">
                    <BloodGroupBadge group={req.bloodGroup} />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-heading text-sm font-bold text-[#172B4D]">
                          {req.code} · {req.patientName}
                        </span>
                        <UrgencyBadge urgency={req.urgency} />
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#667085]">
                        <span className="inline-flex items-center gap-1 font-medium text-[#172B4D]">
                          <MapPin className="h-3.5 w-3.5 text-[#C6283D]" />
                          {req.hospitalName}, {req.city}
                        </span>
                        <span>
                          Quantity: <strong>{remainingUnits}</strong> of {req.unitsNeeded} units
                        </span>
                        {typeof req.distanceKm === 'number' && (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#21966B]">
                            <Navigation className="h-3 w-3" />
                            {req.distanceKm} km away
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {req.donorResponded ? (
                      <Badge tone="success">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Responded ({req.responseStatus ?? 'pledged'})
                      </Badge>
                    ) : (
                      <Button
                        size="sm"
                        leftIcon={<Send className="h-3.5 w-3.5" />}
                        onClick={() => setSelectedRequest(req)}
                      >
                        Respond
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Modal
        open={Boolean(selectedRequest)}
        onClose={() => setSelectedRequest(null)}
        title={`Respond to Request ${selectedRequest?.code ?? ''}`}
        subtitle={
          selectedRequest
            ? `${selectedRequest.hospitalName} · Needs ${selectedRequest.bloodGroup}`
            : undefined
        }
      >
        <div className="space-y-4">
          <div className="rounded-xl bg-[#F7F8FC] p-3.5 text-xs leading-relaxed text-[#667085]">
            Confirming your response notifies the hospital coordinator that you are available for
            screening. Final donation eligibility remains subject to blood-bank clinical review.
          </div>
          <Textarea
            label="Optional Note / Estimated Arrival"
            placeholder="e.g., Available after 3:00 PM today, 20 minutes away..."
            value={responseNote}
            onChange={(e) => setResponseNote(e.target.value)}
          />
          <div className="flex justify-end gap-2.5">
            <Button variant="ghost" onClick={() => setSelectedRequest(null)}>
              Cancel
            </Button>
            <Button isLoading={submitting} onClick={() => void submitResponse()}>
              Confirm Response
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

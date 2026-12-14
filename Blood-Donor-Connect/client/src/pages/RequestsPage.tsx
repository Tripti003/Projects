import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  Building2,
  CheckCircle2,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  Badge,
  BloodGroupBadge,
  RequestStatusBadge,
  UrgencyBadge,
} from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, Skeleton } from '@/components/ui/EmptyState';
import { Input, Select, Textarea } from '@/components/ui/FormField';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import {
  ALL_BLOOD_GROUPS,
  type BloodGroup,
  type BloodRequest,
  type DonorProfile,
  type Hospital,
  type RequestStatus,
  type UrgencyLevel,
} from '@/types/domain';

export function RequestsPage() {
  const [searchParams] = useSearchParams();
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterGroup, setFilterGroup] = useState(searchParams.get('bloodGroup') || '');
  const [filterUrgency, setFilterUrgency] = useState('');

  // Create request modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [patientName, setPatientName] = useState('');
  const [hospitalId, setHospitalId] = useState('hosp-1');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O-');
  const [unitsNeeded, setUnitsNeeded] = useState(2);
  const [urgency, setUrgency] = useState<UrgencyLevel>('urgent');
  const [clinicalNote, setClinicalNote] = useState('');

  // Match modal state
  const [matchTarget, setMatchTarget] = useState<BloodRequest | null>(null);
  const [compatibleDonors, setCompatibleDonors] = useState<DonorProfile[]>([]);
  const [compatibleGroups, setCompatibleGroups] = useState<BloodGroup[]>([]);
  const [loadingMatch, setLoadingMatch] = useState(false);

  const { user } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const canCreateRequest =
    user?.role === 'patient' ||
    user?.role === 'hospital' ||
    user?.role === 'blood_bank' ||
    user?.role === 'admin';
  const canManageRequestStatus =
    user?.role === 'hospital' || user?.role === 'blood_bank' || user?.role === 'admin';

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [reqs, hosps] = await Promise.all([
        networkService.listRequests({
          bloodGroup: filterGroup || undefined,
          urgency: filterUrgency || undefined,
        }),
        networkService.listHospitals(),
      ]);
      setRequests(reqs);
      setHospitals(hosps);
      if (hosps.length > 0 && !hospitalId) {
        setHospitalId(hosps[0].id);
      }
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to load blood requests', 'error');
    } finally {
      setLoading(false);
    }
  }, [filterGroup, filterUrgency, hospitalId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleCreateRequest(e: FormEvent) {
    e.preventDefault();
    if (!patientName.trim()) {
      pushToast('Please enter a patient or case name', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const created = await networkService.createRequest({
        patientName: patientName.trim(),
        requesterRole: 'hospital',
        hospitalId,
        bloodGroup,
        unitsNeeded,
        urgency,
        clinicalNote: clinicalNote.trim(),
      });
      setRequests((prev) => [created, ...prev]);
      setModalOpen(false);
      setPatientName('');
      setClinicalNote('');
      pushToast(`Blood request ${created.code} created`, 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to create request', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function openMatchFinder(req: BloodRequest) {
    setMatchTarget(req);
    setLoadingMatch(true);
    try {
      const res = await networkService.findCompatibleDonors(req.bloodGroup);
      setCompatibleDonors(res.donors);
      setCompatibleGroups(res.compatibleGroups);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to fetch compatible donors', 'error');
      setCompatibleDonors([]);
      setCompatibleGroups([]);
    } finally {
      setLoadingMatch(false);
    }
  }

  async function advanceStatus(req: BloodRequest, nextStatus: RequestStatus) {
    try {
      const updated = await networkService.updateRequestStatus(
        req.id,
        nextStatus,
        nextStatus === 'fulfilled' ? req.unitsNeeded : Math.max(req.unitsFulfilled, 1)
      );
      setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      pushToast(`${updated.code} updated to ${nextStatus.replace('_', ' ')}`, 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge tone="primary" className="mb-2">
            Live Emergency &amp; Scheduled Orders
          </Badge>
          <h1 className="font-heading text-3xl font-extrabold text-[#172B4D]">
            Blood Requests &amp; Compatibility Matching
          </h1>
          <p className="mt-1 text-sm text-[#667085]">
            Coordinate urgent trauma dispatches and match compatible donors in real time.
          </p>
        </div>

        <Button
          onClick={() => {
            if (!user) {
              pushToast('Please sign in as a Patient, Hospital, or Blood Bank to issue a request.', 'info');
              navigate('/login', { state: { from: '/requests' } });
              return;
            }
            if (!canCreateRequest) {
              pushToast('Donor accounts can respond to requests from the Donor Portal.', 'info');
              navigate('/portal/donor');
              return;
            }
            setModalOpen(true);
          }}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Issue Blood Request
        </Button>
      </div>

      {/* Filters */}
      <Card padding="sm" className="mb-6">
        <div className="grid gap-3 sm:grid-cols-3">
          <Select
            label="Filter by Blood Group"
            value={filterGroup}
            onChange={(e) => setFilterGroup(e.target.value)}
          >
            <option value="">All Blood Groups</option>
            {ALL_BLOOD_GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </Select>

          <Select
            label="Filter by Urgency"
            value={filterUrgency}
            onChange={(e) => setFilterUrgency(e.target.value)}
          >
            <option value="">All Urgencies</option>
            <option value="critical">Critical</option>
            <option value="urgent">Urgent</option>
            <option value="standard">Standard</option>
          </Select>

          <div className="flex items-end">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                setFilterGroup('');
                setFilterUrgency('');
              }}
            >
              Reset Filters
            </Button>
          </div>
        </div>
      </Card>

      {/* Requests Grid */}
      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-52" />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="No matching blood requests"
          description="Try clearing your blood group or urgency filter, or issue a new request."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {requests.map((req) => {
            const pct = Math.min(100, Math.round((req.unitsFulfilled / req.unitsNeeded) * 100));
            return (
              <Card key={req.id} hoverable>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <BloodGroupBadge group={req.bloodGroup} size="lg" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-heading text-base font-extrabold text-[#172B4D]">
                          {req.code}
                        </span>
                        <UrgencyBadge urgency={req.urgency} />
                      </div>
                      <p className="text-sm font-medium text-[#172B4D]">{req.patientName}</p>
                    </div>
                  </div>
                  <RequestStatusBadge status={req.status} />
                </div>

                <div className="mt-4 flex items-center gap-2 text-xs font-medium text-[#667085]">
                  <Building2 className="h-4 w-4 text-[#172B4D]" />
                  <span>
                    {req.hospitalName} · {req.city}
                  </span>
                </div>

                {req.clinicalNote && (
                  <p className="mt-2.5 rounded-xl bg-[#F7F8FC] px-3.5 py-2.5 text-xs leading-relaxed text-[#667085]">
                    {req.clinicalNote}
                  </p>
                )}

                <div className="mt-4">
                  <div className="mb-1.5 flex justify-between text-xs font-semibold">
                    <span className="text-[#667085]">Fulfillment Progress</span>
                    <span className="text-[#172B4D]">
                      {req.unitsFulfilled} / {req.unitsNeeded} units ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#EAECF0]">
                    <div
                      className="h-full rounded-full bg-[#21966B] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2.5 border-t border-[#F2F4F7] pt-4">
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Sparkles className="h-3.5 w-3.5 text-[#C6283D]" />}
                    onClick={() => void openMatchFinder(req)}
                  >
                    Find Compatible Donors
                  </Button>
                  {canManageRequestStatus && req.status === 'open' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void advanceStatus(req, 'matched')}
                    >
                      Mark Matched
                    </Button>
                  )}
                  {canManageRequestStatus && req.status !== 'fulfilled' && req.status !== 'cancelled' && (
                    <Button
                      size="sm"
                      variant="success"
                      leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                      onClick={() => void advanceStatus(req, 'fulfilled')}
                    >
                      Mark Fulfilled
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* New Request Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Issue New Blood Request"
        subtitle="Creates a tracked clinical request visible to blood banks and compatible donors."
      >
        <form onSubmit={(e) => void handleCreateRequest(e)} className="space-y-4">
          <Input
            label="Patient or Clinical Case Identifier"
            placeholder="e.g., Trauma Bay #3 or Patient Name"
            value={patientName}
            onChange={(e) => setPatientName(e.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Blood Group Needed"
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
            >
              {ALL_BLOOD_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </Select>
            <Input
              label="Units Needed"
              type="number"
              min={1}
              max={20}
              value={unitsNeeded}
              onChange={(e) => setUnitsNeeded(Number(e.target.value))}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Receiving Hospital"
              value={hospitalId}
              onChange={(e) => setHospitalId(e.target.value)}
            >
              {hospitals.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </Select>
            <Select
              label="Clinical Urgency"
              value={urgency}
              onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
            >
              <option value="critical">Critical (Immediate)</option>
              <option value="urgent">Urgent (&lt; 4 hours)</option>
              <option value="standard">Standard Scheduled</option>
            </Select>
          </div>
          <Textarea
            label="Clinical & Cross-Match Notes"
            placeholder="Specify component requirements (e.g., leukoreduced packed RBCs, CMV-negative)..."
            value={clinicalNote}
            onChange={(e) => setClinicalNote(e.target.value)}
          />
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Dispatch Request
            </Button>
          </div>
        </form>
      </Modal>

      {/* Compatible Donor Match Modal */}
      <Modal
        open={Boolean(matchTarget)}
        onClose={() => setMatchTarget(null)}
        title={`Compatible Donors for ${matchTarget?.bloodGroup ?? ''}`}
        subtitle={
          matchTarget
            ? `Case ${matchTarget.code} at ${matchTarget.hospitalName}`
            : undefined
        }
      >
        {loadingMatch ? (
          <div className="space-y-2.5">
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#F7F8FC] p-3 text-xs text-[#667085]">
              ABO/Rh Compatible Donor Groups:{' '}
              <span className="font-bold text-[#172B4D]">
                {compatibleGroups.join(', ')}
              </span>
            </div>

            {compatibleDonors.length === 0 ? (
              <p className="py-4 text-center text-sm text-[#667085]">
                No donors currently marked available for this group. Check regional blood bank stock.
              </p>
            ) : (
              <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {compatibleDonors.map((donor) => (
                  <div
                    key={donor.id}
                    className="flex items-center justify-between rounded-xl border border-[#E6E9F2] p-3"
                  >
                    <div className="flex items-center gap-3">
                      <BloodGroupBadge group={donor.bloodGroup} size="sm" />
                      <div>
                        <p className="text-sm font-bold text-[#172B4D]">{donor.fullName}</p>
                        <p className="text-xs text-[#667085]">
                          {donor.neighborhood}, {donor.city} · ~{donor.responseTimeMinutes} min ETA
                        </p>
                      </div>
                    </div>
                    <Badge tone="success">
                      <Activity className="h-3 w-3" />
                      Ready
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

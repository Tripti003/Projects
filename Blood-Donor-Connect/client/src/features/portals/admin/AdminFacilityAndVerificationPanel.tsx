import { Building2, CheckCircle2, Droplets, ShieldCheck, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import type { BloodBank, Hospital } from '@/types/domain';
import type { ConfirmActionConfig } from './AdminConfirmDialog';

function facilityBadge(verified: boolean, status?: string) {
  if (verified || status === 'verified') return <Badge tone="success">Verified</Badge>;
  if (status === 'rejected') return <Badge tone="primary">Rejected</Badge>;
  return <Badge tone="warning">Pending Review</Badge>;
}

export function AdminHospitalManagementPanel({
  hospitals,
  onRefresh,
  onConfirmAction,
}: {
  hospitals: Hospital[];
  onRefresh: () => void;
  onConfirmAction: (cfg: ConfirmActionConfig) => void;
}) {
  const { pushToast } = useToast();

  function promptVerify(h: Hospital, nextVerified: boolean) {
    onConfirmAction({
      title: nextVerified
        ? `Verify Hospital · ${h.name}`
        : `Revoke Verification · ${h.name}`,
      description: nextVerified
        ? `Approving ${h.name} (${h.code}) grants full verified emergency dispatch status.`
        : `Revoking verification flags ${h.name} as unverified until accreditation review completes.`,
      confirmLabel: nextVerified ? 'Verify Hospital' : 'Revoke Verification',
      variant: nextVerified ? 'success' : 'primary',
      onConfirm: async () => {
        await networkService.verifyHospitalByAdmin(h.id, nextVerified);
        pushToast(
          `${h.name} ${nextVerified ? 'verified' : 'unverified'}`,
          'success'
        );
        onRefresh();
      },
    });
  }

  return (
    <Card>
      <CardHeader
        title="Hospital Management &amp; Verification"
        subtitle="Only Administrators can verify or revoke hospital clinical accreditation."
        action={<Badge tone="navy">{hospitals.length} hospitals</Badge>}
      />

      <div className="space-y-3">
        {hospitals.map((h) => (
          <div
            key={h.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6E9F2] p-4"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1F3] text-[#C6283D]">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-heading text-sm font-bold text-[#172B4D]">{h.name}</p>
                  {facilityBadge(h.verified, h.verificationStatus)}
                </div>
                <p className="mt-1 text-xs text-[#667085]">
                  {h.code} · {h.accreditation} · {h.address}, {h.city} · {h.activeBeds} beds
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              {!h.verified ? (
                <Button
                  size="sm"
                  variant="success"
                  leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                  onClick={() => promptVerify(h, true)}
                >
                  Verify Hospital
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<XCircle className="h-3.5 w-3.5 text-[#C6283D]" />}
                  onClick={() => promptVerify(h, false)}
                >
                  Revoke
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function AdminBloodBankManagementPanel({
  bloodBanks,
  onRefresh,
  onConfirmAction,
}: {
  bloodBanks: BloodBank[];
  onRefresh: () => void;
  onConfirmAction: (cfg: ConfirmActionConfig) => void;
}) {
  const { pushToast } = useToast();

  function promptBankDecision(bank: BloodBank, status: 'verified' | 'rejected') {
    onConfirmAction({
      title:
        status === 'verified'
          ? `Verify Blood Bank · ${bank.name}`
          : `Reject Blood Bank · ${bank.name}`,
      description:
        status === 'verified'
          ? `Confirming verification enables ${bank.name} (${bank.code}) across regional search and hospital dispatch.`
          : `Rejecting ${bank.name} marks its registration rejected and records an audit note.`,
      confirmLabel: status === 'verified' ? 'Approve & Verify' : 'Reject Registration',
      variant: status === 'verified' ? 'success' : 'primary',
      requireReason: status === 'rejected',
      reasonLabel: 'Rejection / Audit Reason',
      onConfirm: async (note) => {
        await networkService.verifyBloodBankByAdmin(bank.id, status, note);
        pushToast(`${bank.name} marked as ${status}`, 'success');
        onRefresh();
      },
    });
  }

  return (
    <Card>
      <CardHeader
        title="Blood Bank Management"
        subtitle="Verify or reject regional blood bank registrations and monitor cold-chain telemetry."
        action={<Badge tone="navy">{bloodBanks.length} blood banks</Badge>}
      />

      <div className="space-y-3">
        {bloodBanks.map((b) => (
          <div
            key={b.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6E9F2] p-4"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#21966B]">
                <Droplets className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-heading text-sm font-bold text-[#172B4D]">{b.name}</p>
                  {facilityBadge(b.verified, b.verificationStatus)}
                </div>
                <p className="mt-1 text-xs text-[#667085]">
                  {b.code} · {b.address} · {b.temperatureCelsius}°C ({b.coldChainStatus}) ·{' '}
                  {b.capacityUnits.toLocaleString()}u capacity
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              {!b.verified && (
                <Button
                  size="sm"
                  variant="success"
                  leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                  onClick={() => promptBankDecision(b, 'verified')}
                >
                  Verify
                </Button>
              )}
              {b.verificationStatus !== 'rejected' && (
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<XCircle className="h-3.5 w-3.5 text-[#C6283D]" />}
                  onClick={() => promptBankDecision(b, 'rejected')}
                >
                  Reject
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function AdminVerificationQueuePanel({
  hospitals,
  bloodBanks,
  onRefresh,
  onConfirmAction,
}: {
  hospitals: Hospital[];
  bloodBanks: BloodBank[];
  onRefresh: () => void;
  onConfirmAction: (cfg: ConfirmActionConfig) => void;
}) {
  const { pushToast } = useToast();

  const pendingHospitals = hospitals.filter(
    (h) => (h.verificationStatus ?? (h.verified ? 'verified' : 'pending')) === 'pending'
  );
  const pendingBanks = bloodBanks.filter(
    (b) => (b.verificationStatus ?? (b.verified ? 'verified' : 'pending')) === 'pending'
  );

  return (
    <Card>
      <CardHeader
        title="Pending Verification Requests"
        subtitle="Review newly registered hospitals and blood banks awaiting administrative approval"
        action={
          <Badge tone={pendingHospitals.length + pendingBanks.length > 0 ? 'warning' : 'success'}>
            {pendingHospitals.length + pendingBanks.length} pending
          </Badge>
        }
      />

      {pendingHospitals.length === 0 && pendingBanks.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="h-6 w-6" />}
          title="Verification queue is clear"
          description="All pending hospital and blood bank registrations have been reviewed."
        />
      ) : (
        <div className="space-y-3">
          {pendingHospitals.map((h) => (
            <div
              key={h.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB]/40 p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone="navy">Hospital</Badge>
                  <p className="font-heading text-sm font-bold text-[#172B4D]">{h.name}</p>
                </div>
                <p className="mt-1 text-xs text-[#667085]">
                  {h.code} · {h.accreditation} · {h.address}, {h.city}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="success"
                  onClick={() =>
                    onConfirmAction({
                      title: `Approve Hospital · ${h.name}`,
                      description: `Confirm accreditation and verify ${h.name}.`,
                      confirmLabel: 'Approve & Verify',
                      variant: 'success',
                      onConfirm: async () => {
                        await networkService.verifyHospitalByAdmin(h.id, true);
                        pushToast(`${h.name} verified`, 'success');
                        onRefresh();
                      },
                    })
                  }
                >
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    onConfirmAction({
                      title: `Reject Hospital · ${h.name}`,
                      description: `Reject verification request for ${h.name}.`,
                      confirmLabel: 'Reject Request',
                      variant: 'primary',
                      onConfirm: async () => {
                        await networkService.verifyHospitalByAdmin(h.id, false);
                        pushToast(`${h.name} rejected`, 'info');
                        onRefresh();
                      },
                    })
                  }
                >
                  Reject
                </Button>
              </div>
            </div>
          ))}

          {pendingBanks.map((b) => (
            <div
              key={b.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB]/40 p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone="primary">Blood Bank</Badge>
                  <p className="font-heading text-sm font-bold text-[#172B4D]">{b.name}</p>
                </div>
                <p className="mt-1 text-xs text-[#667085]">
                  {b.code} · {b.address} · {b.contactPhone}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="success"
                  onClick={() =>
                    onConfirmAction({
                      title: `Verify Blood Bank · ${b.name}`,
                      description: `Approve and verify ${b.name} (${b.code}).`,
                      confirmLabel: 'Approve & Verify',
                      variant: 'success',
                      onConfirm: async () => {
                        await networkService.verifyBloodBankByAdmin(b.id, 'verified', 'Approved via verification queue');
                        pushToast(`${b.name} verified`, 'success');
                        onRefresh();
                      },
                    })
                  }
                >
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    onConfirmAction({
                      title: `Reject Blood Bank · ${b.name}`,
                      description: `Reject registration for ${b.name}.`,
                      confirmLabel: 'Reject Registration',
                      variant: 'primary',
                      requireReason: true,
                      onConfirm: async (note) => {
                        await networkService.verifyBloodBankByAdmin(b.id, 'rejected', note);
                        pushToast(`${b.name} rejected`, 'info');
                        onRefresh();
                      },
                    })
                  }
                >
                  Reject
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

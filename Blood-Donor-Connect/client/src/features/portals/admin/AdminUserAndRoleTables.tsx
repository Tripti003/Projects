import { useState } from 'react';
import { CheckCircle2, MapPin, ShieldAlert, UserCheck, UserX } from 'lucide-react';
import { Badge, BloodGroupBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/FormField';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import {
  ALL_BLOOD_GROUPS,
  ROLE_LABELS,
  type DonorProfile,
  type PublicUser,
} from '@/types/domain';
import type { ConfirmActionConfig } from './AdminConfirmDialog';

interface UserManagementProps {
  users: PublicUser[];
  onRefresh: () => void;
  onConfirmAction: (cfg: ConfirmActionConfig) => void;
}

export function AdminUserManagementPanel({
  users,
  onRefresh,
  onConfirmAction,
}: UserManagementProps) {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const { user: currentUser } = useAuth();
  const { pushToast } = useToast();

  const filtered = users.filter((u) => {
    if (roleFilter && u.role !== roleFilter) return false;
    if (statusFilter === 'active' && u.suspended) return false;
    if (statusFilter === 'suspended' && !u.suspended) return false;
    if (
      query &&
      !`${u.fullName} ${u.email} ${u.city}`.toLowerCase().includes(query.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  function promptToggleSuspension(target: PublicUser) {
    const nextSuspended = !target.suspended;
    onConfirmAction({
      title: nextSuspended
        ? `Suspend Account · ${target.fullName}`
        : `Activate Account · ${target.fullName}`,
      description: nextSuspended
        ? `Suspending ${target.email} (${ROLE_LABELS[target.role]}) blocks sign-in immediately until reactivated by an Administrator.`
        : `Reactivating ${target.email} restores portal access immediately.`,
      confirmLabel: nextSuspended ? 'Suspend Account' : 'Activate Account',
      variant: nextSuspended ? 'primary' : 'success',
      requireReason: nextSuspended,
      reasonLabel: 'Suspension Justification',
      onConfirm: async (reason) => {
        try {
          await networkService.updateUserAccountStatus(target.id, nextSuspended, reason);
          pushToast(
            `${target.fullName} ${nextSuspended ? 'suspended' : 'activated'}`,
            'success'
          );
          onRefresh();
        } catch (err) {
          pushToast(err instanceof Error ? err.message : 'Unable to update user', 'error');
        }
      },
    });
  }

  return (
    <Card>
      <CardHeader
        title="User Management"
        subtitle="Search, filter, and suspend or activate accounts across all platform roles."
        action={<Badge tone="navy">{filtered.length} users shown</Badge>}
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Input
          label="Search Name, Email, or City"
          placeholder="Search users..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Select
          label="Filter by Role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="">All Roles</option>
          <option value="donor">Donor</option>
          <option value="patient">Patient / Requester</option>
          <option value="hospital">Hospital</option>
          <option value="blood_bank">Blood Bank Staff</option>
          <option value="admin">Administrator</option>
        </Select>
        <Select
          label="Filter by Account Status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </Select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#E6E9F2] text-xs font-bold uppercase tracking-wider text-[#667085]">
              <th className="py-3 pr-4">User</th>
              <th className="py-3 pr-4">Role</th>
              <th className="py-3 pr-4">Location</th>
              <th className="py-3 pr-4">Verification</th>
              <th className="py-3 pr-4">Status</th>
              <th className="py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2F4F7]">
            {filtered.map((u) => {
              const isSelf = currentUser?.id === u.id;
              return (
                <tr key={u.id} className="transition hover:bg-[#F7F8FC]/60">
                  <td className="py-3.5 pr-4">
                    <p className="font-heading text-xs font-bold text-[#172B4D]">
                      {u.fullName}
                    </p>
                    <p className="text-[11px] text-[#667085]">{u.email}</p>
                  </td>
                  <td className="py-3.5 pr-4">
                    <Badge tone="navy">{ROLE_LABELS[u.role]}</Badge>
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-[#667085]">{u.city}</td>
                  <td className="py-3.5 pr-4">
                    <Badge tone={u.verified ? 'success' : 'warning'}>
                      {u.verified ? 'Verified' : 'Unverified'}
                    </Badge>
                  </td>
                  <td className="py-3.5 pr-4">
                    <Badge tone={u.suspended ? 'primary' : 'success'}>
                      {u.suspended ? 'Suspended' : 'Active'}
                    </Badge>
                  </td>
                  <td className="py-3.5 text-right">
                    <Button
                      size="sm"
                      variant={u.suspended ? 'success' : 'outline'}
                      disabled={isSelf}
                      leftIcon={
                        u.suspended ? (
                          <UserCheck className="h-3.5 w-3.5" />
                        ) : (
                          <UserX className="h-3.5 w-3.5 text-[#C6283D]" />
                        )
                      }
                      onClick={() => promptToggleSuspension(u)}
                    >
                      {isSelf ? 'Current Admin' : u.suspended ? 'Activate' : 'Suspend'}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export function AdminDonorManagementPanel({
  donors,
  users,
  onRefresh,
  onConfirmAction,
}: {
  donors: DonorProfile[];
  users: PublicUser[];
  onRefresh: () => void;
  onConfirmAction: (cfg: ConfirmActionConfig) => void;
}) {
  const [bloodFilter, setBloodFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const { pushToast } = useToast();

  const filtered = donors.filter((d) => {
    if (bloodFilter && d.bloodGroup !== bloodFilter) return false;
    if (availabilityFilter && d.availability !== availabilityFilter) return false;
    return true;
  });

  function toggleLinkedUser(donor: DonorProfile) {
    const linked = users.find((u) => u.id === donor.userId);
    if (!linked) {
      pushToast('This seeded donor does not have a linked login record.', 'info');
      return;
    }
    const nextSuspended = !linked.suspended;
    onConfirmAction({
      title: nextSuspended
        ? `Suspend Donor · ${donor.fullName}`
        : `Activate Donor · ${donor.fullName}`,
      description: nextSuspended
        ? 'Suspending this donor disables login and marks them unavailable for matching.'
        : 'Reactivating restores this donor account.',
      confirmLabel: nextSuspended ? 'Suspend Donor' : 'Activate Donor',
      variant: nextSuspended ? 'primary' : 'success',
      requireReason: nextSuspended,
      onConfirm: async (reason) => {
        await networkService.updateUserAccountStatus(linked.id, nextSuspended, reason);
        pushToast(
          `Donor ${donor.fullName} ${nextSuspended ? 'suspended' : 'activated'}`,
          'success'
        );
        onRefresh();
      },
    });
  }

  return (
    <Card>
      <CardHeader
        title="Donor Registrations Monitor"
        subtitle="Track blood groups, availability status, donation counts, and health clearance."
        action={<Badge tone="primary">{filtered.length} donors</Badge>}
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <Select
          label="Blood Group"
          value={bloodFilter}
          onChange={(e) => setBloodFilter(e.target.value)}
        >
          <option value="">All Blood Groups</option>
          {ALL_BLOOD_GROUPS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </Select>
        <Select
          label="Availability"
          value={availabilityFilter}
          onChange={(e) => setAvailabilityFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="available">Available</option>
          <option value="cooldown">Cooldown</option>
          <option value="unavailable">Unavailable</option>
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((donor) => {
          const linked = users.find((u) => u.id === donor.userId);
          return (
            <div
              key={donor.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E6E9F2] p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <BloodGroupBadge group={donor.bloodGroup} />
                    <div>
                      <p className="font-heading text-sm font-bold text-[#172B4D]">
                        {donor.fullName}
                      </p>
                      <p className="flex items-center gap-1 text-xs text-[#667085]">
                        <MapPin className="h-3 w-3" />
                        {donor.neighborhood}, {donor.city}
                      </p>
                    </div>
                  </div>
                  <Badge tone={donor.availability === 'available' ? 'success' : 'warning'}>
                    {donor.availability}
                  </Badge>
                </div>

                <div className="mt-4 flex items-center justify-between text-xs text-[#667085]">
                  <span>{donor.totalDonations} donations</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#21966B]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {donor.verifiedHealthClearance ? 'Health Cleared' : 'Pending'}
                  </span>
                </div>
              </div>

              {linked && (
                <div className="mt-4 border-t border-[#F2F4F7] pt-3">
                  <Button
                    size="sm"
                    variant={linked.suspended ? 'success' : 'outline'}
                    className="w-full"
                    onClick={() => toggleLinkedUser(donor)}
                  >
                    {linked.suspended ? 'Reactivate Donor' : 'Suspend Donor'}
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export function AdminPatientManagementPanel({
  patients,
  onRefresh,
  onConfirmAction,
}: {
  patients: Array<PublicUser & { requestCount: number }>;
  onRefresh: () => void;
  onConfirmAction: (cfg: ConfirmActionConfig) => void;
}) {
  const { pushToast } = useToast();

  function promptToggle(patient: PublicUser) {
    const nextSuspended = !patient.suspended;
    onConfirmAction({
      title: nextSuspended
        ? `Suspend Patient Account · ${patient.fullName}`
        : `Activate Patient Account · ${patient.fullName}`,
      description: nextSuspended
        ? 'Suspending this account prevents submitting new blood requests.'
        : 'Reactivating restores patient portal access.',
      confirmLabel: nextSuspended ? 'Suspend Account' : 'Activate Account',
      variant: nextSuspended ? 'primary' : 'success',
      requireReason: nextSuspended,
      onConfirm: async (reason) => {
        await networkService.updateUserAccountStatus(patient.id, nextSuspended, reason);
        pushToast(
          `${patient.fullName} ${nextSuspended ? 'suspended' : 'activated'}`,
          'success'
        );
        onRefresh();
      },
    });
  }

  return (
    <Card>
      <CardHeader
        title="Patient &amp; Requester Management"
        subtitle="Monitor registered patients, verification state, and blood request volume."
        action={<Badge tone="navy">{patients.length} patients</Badge>}
      />

      <div className="space-y-3">
        {patients.map((p) => (
          <div
            key={p.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6E9F2] p-4"
          >
            <div>
              <div className="flex items-center gap-2">
                <p className="font-heading text-sm font-bold text-[#172B4D]">
                  {p.fullName}
                </p>
                <Badge tone={p.verified ? 'success' : 'warning'}>
                  {p.verified ? 'Verified' : 'Unverified'}
                </Badge>
                {p.suspended && (
                  <Badge tone="primary">
                    <ShieldAlert className="h-3 w-3" />
                    Suspended
                  </Badge>
                )}
              </div>
              <p className="mt-1 text-xs text-[#667085]">
                {p.email} · {p.location ?? p.city} ·{' '}
                <strong className="text-[#172B4D]">{p.requestCount} request(s)</strong>
              </p>
            </div>

            <Button
              size="sm"
              variant={p.suspended ? 'success' : 'outline'}
              onClick={() => promptToggle(p)}
            >
              {p.suspended ? 'Activate' : 'Suspend'}
            </Button>
          </div>
        ))}
      </div>
    </Card>
  );
}

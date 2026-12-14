import { useState } from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  Edit3,
  Info,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Badge, BloodGroupBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import type { DonorDashboardData } from '@/types/domain';

interface DonorOverviewCardsProps {
  dashboard: DonorDashboardData;
  onRefresh: () => void;
  onNavigateSection: (section: string) => void;
}

export function DonorOverviewCards({
  dashboard,
  onRefresh,
  onNavigateSection,
}: DonorOverviewCardsProps) {
  const [toggling, setToggling] = useState(false);
  const { pushToast } = useToast();

  const { profile, accountVerified, eligibility, profileCompletion } = dashboard;
  const isAvailable = profile.availability === 'available';

  async function handleAvailabilityToggle(nextAvailable: boolean) {
    setToggling(true);
    const nextStatus = nextAvailable ? 'available' : 'unavailable';
    try {
      await networkService.updateDonorAvailability(profile.id, nextStatus);
      pushToast(`Availability updated to ${nextStatus}`, 'success');
      onRefresh();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to update availability', 'error');
    } finally {
      setToggling(false);
    }
  }

  const locationDisplay = [profile.neighborhood, profile.city, profile.pinCode]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="space-y-6">
      {/* 1. Welcome Banner + 3. Availability Toggle */}
      <Card className="bg-white">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="primary">
                <Sparkles className="h-3 w-3" />
                Every Drop Connects a Life
              </Badge>
              <Badge tone={accountVerified ? 'success' : 'warning'}>
                <ShieldCheck className="h-3 w-3" />
                {accountVerified ? 'Verified Donor' : 'Verification Pending'}
              </Badge>
            </div>
            <h2 className="mt-3 font-heading text-2xl font-extrabold text-[#172B4D] sm:text-3xl">
              Welcome back, {profile.fullName}
            </h2>
            <p className="mt-1 text-sm text-[#667085]">
              Manage your donation availability, track your recovery timeline, and respond to nearby patient needs.
            </p>
          </div>

          {/* 3. Interactive Availability Toggle */}
          <div className="flex flex-col items-start gap-2 rounded-2xl border border-[#E6E9F2] bg-[#F7F8FC] p-4 sm:min-w-[280px]">
            <div className="flex w-full items-center justify-between gap-4">
              <div>
                <p className="font-heading text-xs font-bold uppercase tracking-wider text-[#667085]">
                  Donation Availability
                </p>
                <p className="mt-0.5 text-sm font-bold text-[#172B4D]">
                  {isAvailable ? 'Available to Donate' : 'Currently Unavailable'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isAvailable}
                aria-label="Toggle donor availability"
                disabled={toggling}
                onClick={() => void handleAvailabilityToggle(!isAvailable)}
                className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#C6283D]/20 disabled:opacity-60 ${
                  isAvailable ? 'bg-[#21966B]' : 'bg-[#CBD5E1]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                    isAvailable ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <div className="flex w-full gap-2 pt-1">
              <Button
                size="sm"
                variant={isAvailable ? 'success' : 'outline'}
                className="flex-1"
                disabled={toggling || isAvailable}
                onClick={() => void handleAvailabilityToggle(true)}
              >
                Available
              </Button>
              <Button
                size="sm"
                variant={!isAvailable ? 'secondary' : 'outline'}
                className="flex-1"
                disabled={toggling || !isAvailable}
                onClick={() => void handleAvailabilityToggle(false)}
              >
                Unavailable
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Row: 2. Profile Summary Card + 4. Eligibility Card + 8. Profile Completion */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* 2. Profile Summary Card */}
        <Card hoverable className="flex flex-col justify-between lg:col-span-4">
          <div>
            <CardHeader
              title="Profile Summary"
              action={
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                  onClick={() => onNavigateSection('profile')}
                >
                  Edit
                </Button>
              }
            />
            <div className="flex items-center gap-3.5">
              <BloodGroupBadge group={profile.bloodGroup} size="lg" />
              <div>
                <p className="font-heading text-base font-bold text-[#172B4D]">
                  {profile.fullName}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-[#667085]">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C6283D]" />
                  <span>{locationDisplay || profile.city}</span>
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2.5 border-t border-[#F2F4F7] pt-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#667085]">Blood Group</span>
                <span className="font-heading font-bold text-[#C6283D]">
                  {profile.bloodGroup}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#667085]">Verification Status</span>
                <Badge tone={accountVerified ? 'success' : 'warning'}>
                  <CheckCircle2 className="h-3 w-3" />
                  {accountVerified ? 'Verified' : 'Pending OTP'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#667085]">Completed Donations</span>
                <span className="font-semibold text-[#172B4D]">
                  {profile.totalDonations} donations
                </span>
              </div>
            </div>
          </div>
        </Card>

        {/* 4. Donation Eligibility Card */}
        <Card hoverable className="flex flex-col justify-between lg:col-span-5">
          <div>
            <CardHeader
              title="Donation Eligibility Tracker"
              subtitle={`~${eligibility.waitingPeriodDays}-day recovery guideline`}
              action={
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF1F3] text-[#C6283D]">
                  <CalendarCheck2 className="h-4.5 w-4.5" />
                </div>
              }
            />

            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F7F8FC] p-3.5 text-xs">
              <div>
                <p className="text-[#667085]">Last Donation Date</p>
                <p className="mt-1 font-heading text-sm font-bold text-[#172B4D]">
                  {eligibility.lastDonationDate ?? 'None recorded'}
                </p>
              </div>
              <div>
                <p className="text-[#667085]">Next Eligible Window</p>
                <p className="mt-1 font-heading text-sm font-bold text-[#21966B]">
                  {eligibility.nextEligibleDate}
                </p>
              </div>
            </div>

            <div className="mt-4">
              <Badge tone={eligibility.windowElapsed ? 'success' : 'warning'}>
                {eligibility.statusLabel}
              </Badge>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#E6E9F2] bg-white p-3 text-[11px] leading-relaxed text-[#667085]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#172B4D]" />
            <span>{eligibility.medicalApprovalNotice}</span>
          </div>
        </Card>

        {/* 8. Profile Completion Indicator */}
        <Card hoverable className="flex flex-col justify-between lg:col-span-3">
          <div>
            <CardHeader
              title="Profile Completion"
              action={
                <span className="font-heading text-lg font-extrabold text-[#C6283D]">
                  {profileCompletion.percent}%
                </span>
              }
            />

            <div className="h-2.5 overflow-hidden rounded-full bg-[#EAECF0]">
              <div
                className="h-full rounded-full bg-[#21966B] transition-all duration-300"
                style={{ width: `${profileCompletion.percent}%` }}
              />
            </div>

            <p className="mt-3 text-xs text-[#667085]">
              {profileCompletion.completedCount} of {profileCompletion.totalCount} profile details
              complete.
            </p>

            {profileCompletion.missingFields.length > 0 ? (
              <div className="mt-3 rounded-xl bg-[#FFFBEB] p-2.5 text-[11px] text-[#92400E]">
                Missing: {profileCompletion.missingFields.join(', ')}
              </div>
            ) : (
              <div className="mt-3 rounded-xl bg-[#ECFDF5] p-2.5 text-[11px] font-semibold text-[#21966B]">
                All required donor fields are complete.
              </div>
            )}
          </div>

          <Button
            size="sm"
            variant="outline"
            className="mt-4 w-full"
            onClick={() => onNavigateSection('profile')}
          >
            {profileCompletion.missingFields.length > 0
              ? 'Complete Profile'
              : 'Update Profile'}
          </Button>
        </Card>
      </div>
    </div>
  );
}

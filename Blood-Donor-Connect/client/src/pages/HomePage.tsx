import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Droplets,
  HeartHandshake,
  Info,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Thermometer,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import { HeroNetworkIllustration } from '@/components/illustrations/HealthcareIllustrations';
import {
  Badge,
  BloodGroupBadge,
  RequestStatusBadge,
  UrgencyBadge,
} from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { networkService } from '@/services/networkService';
import {
  ALL_BLOOD_GROUPS,
  type BloodBank,
  type BloodGroup,
  type BloodInventoryItem,
  type BloodRequest,
  type DonorProfile,
  type NetworkOverview,
} from '@/types/domain';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Register',
    description:
      'Create your verified Donor, Patient, or Hospital profile in minutes with your blood group, location, and eligibility details.',
    icon: UserPlus,
    actionLabel: 'Create Donor Profile',
    to: '/register?role=donor',
  },
  {
    step: '02',
    title: 'Connect',
    description:
      'Our ABO/Rh compatibility engine matches urgent clinical requests with nearby eligible donors and cold-chain blood banks.',
    icon: Zap,
    actionLabel: 'Browse Active Requests',
    to: '/requests',
  },
  {
    step: '03',
    title: 'Save Lives',
    description:
      'Coordinate safe, screened donations and real-time hospital unit dispatches when every second counts.',
    icon: HeartHandshake,
    actionLabel: 'Explore Role Portals',
    to: '/portal',
  },
] as const;

const BLOOD_GROUP_ORDER: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const COMPATIBILITY_GUIDE: Record<
  BloodGroup,
  { receivesFrom: BloodGroup[]; donatesTo: BloodGroup[]; note: string }
> = {
  'A+': {
    receivesFrom: ['A+', 'A-', 'O+', 'O-'],
    donatesTo: ['A+', 'AB+'],
    note: 'Second most common blood type; vital for surgical and oncology care.',
  },
  'A-': {
    receivesFrom: ['A-', 'O-'],
    donatesTo: ['A+', 'A-', 'AB+', 'AB-'],
    note: 'High demand for platelets and Rh-negative red cell cross-matching.',
  },
  'B+': {
    receivesFrom: ['B+', 'B-', 'O+', 'O-'],
    donatesTo: ['B+', 'AB+'],
    note: 'Supports trauma stabilization and chronic transfusion therapy.',
  },
  'B-': {
    receivesFrom: ['B-', 'O-'],
    donatesTo: ['B+', 'B-', 'AB+', 'AB-'],
    note: 'Rare Rh-negative type frequently needed in regional emergency reserves.',
  },
  'AB+': {
    receivesFrom: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    donatesTo: ['AB+'],
    note: 'Universal red blood cell recipient and universal plasma donor.',
  },
  'AB-': {
    receivesFrom: ['A-', 'B-', 'AB-', 'O-'],
    donatesTo: ['AB+', 'AB-'],
    note: 'Rarest blood group; critical for neonatal and universal plasma supply.',
  },
  'O+': {
    receivesFrom: ['O+', 'O-'],
    donatesTo: ['O+', 'A+', 'B+', 'AB+'],
    note: 'Most transfused blood group across emergency and maternity departments.',
  },
  'O-': {
    receivesFrom: ['O-'],
    donatesTo: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    note: 'Universal red blood cell donor used immediately in trauma emergencies.',
  },
};

const WHY_CHOOSE_ITEMS = [
  {
    title: 'Clinical Trust & Verification',
    description:
      'Every hospital, blood bank, and cleared donation record follows strict screening standards with an auditable trail.',
    icon: ShieldCheck,
    tone: 'bg-[#ECFDF5] text-[#21966B]',
  },
  {
    title: '24/7 Network Accessibility',
    description:
      'Unified access across Donors, Patients, Hospitals, and Blood Banks from any desktop or mobile device.',
    icon: Users,
    tone: 'bg-[#172B4D]/8 text-[#172B4D]',
  },
  {
    title: 'Quick Compatibility Connections',
    description:
      'Instant ABO/Rh cross-match rules pair urgent hospital cases with nearby ready donors in seconds.',
    icon: Zap,
    tone: 'bg-[#FFF1F3] text-[#C6283D]',
  },
  {
    title: 'Donor Eligibility Tracking',
    description:
      'Automated 90-day recovery cooldown tracking and one-click availability toggles protect donor well-being.',
    icon: CalendarCheck2,
    tone: 'bg-[#ECFDF5] text-[#21966B]',
  },
] as const;

export function HomePage() {
  const [overview, setOverview] = useState<NetworkOverview | null>(null);
  const [inventory, setInventory] = useState<BloodInventoryItem[]>([]);
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [bloodBanks, setBloodBanks] = useState<BloodBank[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState<BloodGroup>('O-');

  // Compatible Donor modal state for Emergency Requests on Landing Page
  const [matchRequest, setMatchRequest] = useState<BloodRequest | null>(null);
  const [matchedDonors, setMatchedDonors] = useState<DonorProfile[]>([]);
  const [compatibleGroups, setCompatibleGroups] = useState<BloodGroup[]>([]);
  const [loadingMatch, setLoadingMatch] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    Promise.all([
      networkService.getOverview(),
      networkService.listInventory(),
      networkService.listRequests(),
      networkService.listBloodBanks(),
    ])
      .then(([ov, inv, reqs, banks]) => {
        setOverview(ov);
        setInventory(inv);
        setRequests(reqs.slice(0, 3));
        setBloodBanks(banks);
      })
      .catch(() => {
        // Gracefully degrade when offline; fallback telemetry counters stay hidden
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.slice(1);
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [location.hash]);

  async function openMatchModal(req: BloodRequest) {
    setMatchRequest(req);
    setLoadingMatch(true);
    try {
      const res = await networkService.findCompatibleDonors(req.bloodGroup);
      setMatchedDonors(res.donors);
      setCompatibleGroups(res.compatibleGroups);
    } catch {
      setMatchedDonors([]);
      setCompatibleGroups([]);
    } finally {
      setLoadingMatch(false);
    }
  }

  const isDemoMode = overview?.storageMode !== 'postgres';

  const stockByGroup = BLOOD_GROUP_ORDER.map((group) => {
    const units = inventory
      .filter((i) => i.bloodGroup === group)
      .reduce((sum, item) => sum + item.unitsAvailable, 0);
    const status = units <= 15 ? 'critical' : units <= 30 ? 'low' : 'healthy';
    return { group, units, status };
  });

  const selectedGroupInfo = COMPATIBILITY_GUIDE[selectedGroup];
  const selectedGroupUnits =
    stockByGroup.find((s) => s.group === selectedGroup)?.units ?? 0;

  return (
    <div>
      {/* 2. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#E6E9F2] bg-white">
        {/* Subtle decorative background radial accents (clean white-first aesthetic) */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#FFF1F3] opacity-70 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-12 h-72 w-72 rounded-full bg-[#ECFDF5] opacity-60 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="animate-fade-up lg:col-span-6">
            <Badge tone="primary" className="mb-5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E63950]" />
              Blood Donor Connect · Every Drop Connects a Life
            </Badge>

            <h1 className="font-heading text-4xl font-extrabold leading-[1.12] text-[#172B4D] sm:text-5xl lg:text-[3.25rem]">
              Someone&apos;s Life Could Depend on{' '}
              <span className="text-[#C6283D]">Your Donation.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#667085] sm:text-lg">
              Connect with verified blood donors, hospitals and blood banks. Find
              compatible blood when every second matters.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Button
                size="lg"
                onClick={() => navigate('/requests')}
                leftIcon={<Search className="h-4 w-4" />}
              >
                Find Blood
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate('/register?role=donor')}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Become a Donor
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-[#667085]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#21966B]" />
                Verified Blood Banks
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#21966B]" />
                Instant ABO/Rh Matching
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#21966B]" />
                Safe 90-Day Eligibility Guard
              </span>
            </div>
          </div>

          <div className="animate-fade-up lg:col-span-6">
            <HeroNetworkIllustration />
          </div>
        </div>
      </section>

      {/* 3. STATISTICS SECTION */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-2xl font-extrabold text-[#172B4D]">
              Network Impact &amp; Live Readiness
            </h2>
            <p className="mt-1 text-sm text-[#667085]">
              Snapshot of active platform capacity across donors, blood banks, and requests.
            </p>
          </div>
          <Badge tone={isDemoMode ? 'warning' : 'success'}>
            <Info className="h-3.5 w-3.5" />
            {isDemoMode
              ? 'Demonstration Figures (Sample Data Until Connected to Live DB)'
              : 'Live Production Database Telemetry'}
          </Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card hoverable>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
                  Registered Donors
                </p>
                <p className="mt-2 font-heading text-3xl font-extrabold text-[#172B4D]">
                  {loading ? '—' : overview?.totalRegisteredDonors ?? 6}
                </p>
                <p className="mt-1.5 text-xs text-[#667085]">
                  {loading ? 'Loading...' : `${overview?.availableDonors ?? 5} currently available`}
                  {isDemoMode ? ' · Demo seed' : ''}
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1F3] text-[#C6283D]">
                <Users className="h-5 w-5" />
              </div>
            </div>
          </Card>

          <Card hoverable>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
                  Successful Connections
                </p>
                <p className="mt-2 font-heading text-3xl font-extrabold text-[#21966B]">
                  {loading ? '—' : `${overview?.fulfillmentRatePercent ?? 98}%`}
                </p>
                <p className="mt-1.5 text-xs text-[#667085]">
                  Matched &amp; fulfilled SLA{isDemoMode ? ' · Demo figure' : ''}
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#21966B]">
                <HeartHandshake className="h-5 w-5" />
              </div>
            </div>
          </Card>

          <Card hoverable>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
                  Verified Blood Banks
                </p>
                <p className="mt-2 font-heading text-3xl font-extrabold text-[#172B4D]">
                  {loading ? '—' : overview?.partnerBloodBanks ?? 2}
                </p>
                <p className="mt-1.5 text-xs text-[#667085]">
                  {loading ? 'Loading...' : `${overview?.totalInventoryUnits ?? 257} units tracked`}
                  {isDemoMode ? ' · Demo seed' : ''}
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#172B4D]/8 text-[#172B4D]">
                <Droplets className="h-5 w-5" />
              </div>
            </div>
          </Card>

          <Card hoverable>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
                  Active Requests
                </p>
                <p className="mt-2 font-heading text-3xl font-extrabold text-[#C6283D]">
                  {loading ? '—' : overview?.activeRequests ?? 3}
                </p>
                <p className="mt-1.5 text-xs text-[#667085]">
                  {loading ? 'Loading...' : `${overview?.criticalRequests ?? 2} critical priority`}
                  {isDemoMode ? ' · Demo seed' : ''}
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1F3] text-[#C6283D]">
                <Activity className="h-5 w-5" />
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* 4. HOW IT WORKS SECTION */}
      <section
        id="how-it-works"
        className="scroll-mt-20 border-y border-[#E6E9F2] bg-white py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge tone="navy" className="mb-3">
              Simple Clinical Workflow
            </Badge>
            <h2 className="font-heading text-3xl font-extrabold text-[#172B4D]">
              How Blood Donor Connect Works
            </h2>
            <p className="mt-2 text-sm text-[#667085] sm:text-base">
              Three streamlined steps from registration to life-saving hospital delivery.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.step} hoverable className="flex flex-col justify-between">
                  <div>
                    <div className="mb-5 flex items-center justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF1F3] text-[#C6283D]">
                        <Icon className="h-6 w-6" />
                      </div>
                      <span className="font-heading text-2xl font-extrabold text-[#E4E7EC]">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="font-heading text-xl font-bold text-[#172B4D]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#667085]">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-6 border-t border-[#F2F4F7] pt-4">
                    <Link
                      to={item.to}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C6283D] hover:underline"
                    >
                      {item.actionLabel}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. BLOOD GROUPS SECTION */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge tone="primary" className="mb-2">
              ABO &amp; Rh Compatibility Explorer
            </Badge>
            <h2 className="font-heading text-3xl font-extrabold text-[#172B4D]">
              All 8 Blood Groups &amp; Live Stock
            </h2>
            <p className="mt-1 text-sm text-[#667085]">
              Select any blood group to inspect current bank stock and compatibility rules.
            </p>
          </div>
          <Link
            to="/directory?tab=donors"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C6283D] hover:underline"
          >
            Browse All Donors
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:grid-cols-8">
          {loading
            ? ALL_BLOOD_GROUPS.map((g) => <Skeleton key={g} className="h-28" />)
            : stockByGroup.map((item) => {
                const isSelected = selectedGroup === item.group;
                return (
                  <button
                    key={item.group}
                    type="button"
                    onClick={() => setSelectedGroup(item.group)}
                    className={`rounded-2xl border p-4 text-center transition-all ${
                      isSelected
                        ? 'border-[#C6283D] bg-white shadow-[0_12px_28px_rgba(198,40,61,0.12)] ring-2 ring-[#C6283D]/15'
                        : 'border-[#E6E9F2] bg-white shadow-card hover:border-[#D0D5DD]'
                    }`}
                  >
                    <div className="mx-auto flex justify-center">
                      <BloodGroupBadge group={item.group} size="lg" />
                    </div>
                    <p className="mt-3 font-heading text-xl font-extrabold text-[#172B4D]">
                      {item.units}
                    </p>
                    <p className="text-[11px] font-medium text-[#667085]">units ready</p>
                  </button>
                );
              })}
        </div>

        {/* Selected Blood Group Compatibility Detail Strip */}
        <Card className="mt-5">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4">
              <BloodGroupBadge group={selectedGroup} size="lg" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-heading text-lg font-bold text-[#172B4D]">
                    Blood Group {selectedGroup}
                  </h3>
                  <Badge tone="success">{selectedGroupUnits} units in network</Badge>
                </div>
                <p className="mt-1 text-sm text-[#667085]">{selectedGroupInfo.note}</p>
                <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-xs">
                  <span className="text-[#667085]">
                    Can receive from:{' '}
                    <strong className="text-[#172B4D]">
                      {selectedGroupInfo.receivesFrom.join(', ')}
                    </strong>
                  </span>
                  <span className="text-[#667085]">
                    Can donate to:{' '}
                    <strong className="text-[#C6283D]">
                      {selectedGroupInfo.donatesTo.join(', ')}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  navigate(`/directory?tab=donors&bloodGroup=${encodeURIComponent(selectedGroup)}`)
                }
              >
                Find {selectedGroup} Donors
              </Button>
              <Button
                size="sm"
                onClick={() =>
                  navigate(`/requests?bloodGroup=${encodeURIComponent(selectedGroup)}`)
                }
              >
                View {selectedGroup} Requests
              </Button>
            </div>
          </div>
        </Card>
      </section>

      {/* 6. EMERGENCY BLOOD REQUESTS SECTION */}
      <section className="border-y border-[#E6E9F2] bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge tone="primary" className="mb-2">
                Priority Clinical Dispatch
              </Badge>
              <h2 className="font-heading text-3xl font-extrabold text-[#172B4D]">
                Emergency Blood Requests
              </h2>
              <p className="mt-1 text-sm text-[#667085]">
                Verified hospital and patient requests prioritized by medical urgency.
              </p>
            </div>
            <Button variant="outline" onClick={() => navigate('/requests')}>
              View All &amp; Issue Request
            </Button>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {loading
              ? [1, 2, 3].map((n) => <Skeleton key={n} className="h-60" />)
              : requests.map((req) => {
                  const pct = Math.min(
                    100,
                    Math.round((req.unitsFulfilled / req.unitsNeeded) * 100)
                  );
                  return (
                    <Card key={req.id} hoverable className="flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <BloodGroupBadge group={req.bloodGroup} />
                            <div>
                              <p className="font-heading text-sm font-bold text-[#172B4D]">
                                {req.code}
                              </p>
                              <p className="text-xs font-medium text-[#667085]">
                                {req.patientName}
                              </p>
                            </div>
                          </div>
                          <UrgencyBadge urgency={req.urgency} />
                        </div>

                        <div className="mt-4 space-y-2 text-xs text-[#667085]">
                          <p className="flex items-center gap-1.5 font-semibold text-[#172B4D]">
                            <Building2 className="h-3.5 w-3.5 text-[#667085]" />
                            {req.hospitalName}
                          </p>
                          <p className="line-clamp-2">{req.clinicalNote}</p>
                        </div>

                        <div className="mt-4">
                          <div className="mb-1 flex justify-between text-[11px] font-semibold">
                            <span className="text-[#667085]">Fulfillment</span>
                            <span className="text-[#172B4D]">
                              {req.unitsFulfilled} / {req.unitsNeeded} units
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-[#EAECF0]">
                            <div
                              className="h-full rounded-full bg-[#21966B]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#F2F4F7] pt-4">
                        <RequestStatusBadge status={req.status} />
                        <Button
                          size="sm"
                          variant="outline"
                          leftIcon={<Sparkles className="h-3.5 w-3.5 text-[#C6283D]" />}
                          onClick={() => void openMatchModal(req)}
                        >
                          Match Donors
                        </Button>
                      </div>
                    </Card>
                  );
                })}
          </div>
        </div>
      </section>

      {/* 7. NEARBY BLOOD BANKS SECTION */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge tone="success" className="mb-2">
              Accredited Cold-Chain Hubs
            </Badge>
            <h2 className="font-heading text-3xl font-extrabold text-[#172B4D]">
              Nearby Blood Banks
            </h2>
            <p className="mt-1 text-sm text-[#667085]">
              Inspect facility locations, operating hours, and currently available blood groups.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => navigate('/directory?tab=blood_banks')}
          >
            Explore All Blood Banks
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {loading
            ? [1, 2].map((n) => <Skeleton key={n} className="h-64" />)
            : bloodBanks.map((bank) => {
                const bankInventory = inventory.filter(
                  (item) => item.bloodBankId === bank.id
                );
                return (
                  <Card key={bank.id} hoverable>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-heading text-lg font-bold text-[#172B4D]">
                          {bank.name}
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-[#667085]">
                          <MapPin className="h-3.5 w-3.5 text-[#C6283D]" />
                          {bank.address}
                        </p>
                      </div>
                      <Badge tone={bank.coldChainStatus === 'optimal' ? 'success' : 'warning'}>
                        <Thermometer className="h-3 w-3" />
                        {bank.temperatureCelsius}°C {bank.coldChainStatus}
                      </Badge>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[#667085]">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        {bank.operatingHours}
                      </span>
                      <span>Capacity: {bank.capacityUnits.toLocaleString()} units</span>
                    </div>

                    <div className="mt-5 border-t border-[#F2F4F7] pt-4">
                      <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#667085]">
                        Available Blood Groups
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {bankInventory.map((unit) => (
                          <span
                            key={unit.id}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E9F2] bg-[#F7F8FC] px-2.5 py-1 text-xs font-semibold text-[#172B4D]"
                          >
                            <span className="font-heading font-extrabold text-[#C6283D]">
                              {unit.bloodGroup}
                            </span>
                            <span>{unit.unitsAvailable}u</span>
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 flex justify-end">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate('/portal/blood_bank')}
                        rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                      >
                        Manage Stock &amp; Dispatch
                      </Button>
                    </div>
                  </Card>
                );
              })}
        </div>
      </section>

      {/* 8. WHY CHOOSE US SECTION */}
      <section
        id="about-us"
        className="scroll-mt-20 border-t border-[#E6E9F2] bg-white py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge tone="navy" className="mb-3">
              Why Choose Blood Donor Connect
            </Badge>
            <h2 className="font-heading text-3xl font-extrabold text-[#172B4D]">
              Built for Healthcare Speed, Safety &amp; Transparency
            </h2>
            <p className="mt-2 text-sm text-[#667085] sm:text-base">
              Designed in collaboration with clinical workflows so patients and hospitals
              never lose precious time searching disconnected lists.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} hoverable>
                  <div
                    className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${item.tone}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-heading text-base font-bold text-[#172B4D]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#667085]">
                    {item.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. CALL TO ACTION SECTION */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[28px] bg-[#172B4D] px-6 py-12 text-white shadow-[0_24px_60px_rgba(23,43,77,0.18)] sm:px-12 lg:py-14">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#C6283D]/25 blur-3xl" />

          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#A7F3D0]">
                <HeartHandshake className="h-3.5 w-3.5" />
                One Donation Can Save Up to Three Lives
              </span>
              <h2 className="mt-4 font-heading text-3xl font-extrabold leading-tight text-white sm:text-4xl">
                Ready to make an immediate impact in your community?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/80 sm:text-base">
                Join Blood Donor Connect today, keep your eligibility status up to date,
                and receive alerts only when a compatible patient or hospital needs your type.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <Button
                size="lg"
                onClick={() => navigate('/register?role=donor')}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Become a Donor
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:border-white/40"
                onClick={() => navigate('/requests')}
              >
                Find Blood
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Compatible Donor Quick-Match Modal */}
      <Modal
        open={Boolean(matchRequest)}
        onClose={() => setMatchRequest(null)}
        title={`Compatible Donors for ${matchRequest?.bloodGroup ?? ''}`}
        subtitle={
          matchRequest
            ? `${matchRequest.code} · ${matchRequest.hospitalName}`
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
              <strong className="text-[#172B4D]">{compatibleGroups.join(', ')}</strong>
            </div>

            {matchedDonors.length === 0 ? (
              <p className="py-4 text-center text-sm text-[#667085]">
                No donors currently marked available for this group.
              </p>
            ) : (
              <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
                {matchedDonors.map((donor) => (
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
                    <Badge tone="success">Ready</Badge>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setMatchRequest(null)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  const group = matchRequest?.bloodGroup ?? '';
                  setMatchRequest(null);
                  navigate(`/requests?bloodGroup=${encodeURIComponent(group)}`);
                }}
              >
                Open Requests Desk
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

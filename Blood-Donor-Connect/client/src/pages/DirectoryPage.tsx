import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, Clock, Droplets, MapPin, Phone, Search, ShieldCheck, Thermometer } from 'lucide-react';
import { Badge, BloodGroupBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, Skeleton } from '@/components/ui/EmptyState';
import { Input, Select } from '@/components/ui/FormField';
import { networkService } from '@/services/networkService';
import {
  ALL_BLOOD_GROUPS,
  type BloodBank,
  type Hospital,
  type SafeDonorSearchItem,
} from '@/types/domain';

type DirectoryTab = 'donors' | 'hospitals' | 'blood_banks';

export function DirectoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const groupParam = searchParams.get('bloodGroup') || '';

  const initialTab: DirectoryTab =
    tabParam === 'blood_banks' || tabParam === 'hospitals' ? tabParam : 'donors';

  const [tab, setTab] = useState<DirectoryTab>(initialTab);
  const [donors, setDonors] = useState<SafeDonorSearchItem[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [bloodBanks, setBloodBanks] = useState<BloodBank[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [bloodFilter, setBloodFilter] = useState(groupParam);
  const [cityQuery, setCityQuery] = useState('');

  useEffect(() => {
    const nextTab: DirectoryTab =
      tabParam === 'blood_banks' || tabParam === 'hospitals' ? tabParam : 'donors';
    setTab(nextTab);
    if (groupParam) {
      setBloodFilter(groupParam);
    }
  }, [tabParam, groupParam]);

  function selectTab(nextTab: DirectoryTab) {
    setTab(nextTab);
    const next = new URLSearchParams(searchParams);
    next.set('tab', nextTab);
    setSearchParams(next, { replace: true });
  }

  useEffect(() => {
    setLoading(true);
    setLoadError('');
    Promise.all([
      networkService.searchSafeDonors(),
      networkService.listHospitals(),
      networkService.listBloodBanks(),
    ])
      .then(([d, h, b]) => {
        setDonors(d);
        setHospitals(h);
        setBloodBanks(b);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Unable to load network directory.');
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredDonors = donors.filter((d) => {
    if (bloodFilter && d.bloodGroup !== bloodFilter) return false;
    if (
      cityQuery &&
      !`${d.city} ${d.neighborhood} ${d.displayName}`
        .toLowerCase()
        .includes(cityQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge tone="navy" className="mb-2">
            Verified Healthcare Network
          </Badge>
          <h1 className="font-heading text-3xl font-extrabold text-[#172B4D]">
            Donors, Hospitals &amp; Blood Banks
          </h1>
          <p className="mt-1 text-sm text-[#667085]">
            Browse verified voluntary donors, accredited trauma hospitals, and 24/7 cold-chain facilities.
          </p>
        </div>

        <div className="flex flex-wrap rounded-xl border border-[#E6E9F2] bg-white p-1 shadow-xs">
          {(
            [
              { id: 'donors', label: `Donors (${donors.length})` },
              { id: 'hospitals', label: `Hospitals (${hospitals.length})` },
              { id: 'blood_banks', label: `Blood Banks (${bloodBanks.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                tab === item.id
                  ? 'bg-[#C6283D] text-white'
                  : 'text-[#667085] hover:text-[#172B4D]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loadError && (
        <div className="mb-6 rounded-2xl border border-[#FECDD3] bg-[#FFF1F3] px-4 py-3 text-sm font-medium text-[#C6283D]">
          {loadError}
        </div>
      )}

      {tab === 'donors' && (
        <>
          <Card padding="sm" className="mb-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Search by Name, City, or Neighborhood"
                placeholder="e.g., Boston, Back Bay, Elena..."
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
              />
              <Select
                label="Filter Blood Group"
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
            </div>
          </Card>

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-44" />
              ))}
            </div>
          ) : filteredDonors.length === 0 ? (
            <EmptyState
              icon={<Search className="h-6 w-6" />}
              title="No matching donors found"
              description="Try adjusting your city search or clearing the blood group filter."
              action={
                (cityQuery || bloodFilter) ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setCityQuery('');
                      setBloodFilter('');
                    }}
                  >
                    Clear Filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredDonors.map((donor) => (
                  <Card key={donor.id} hoverable>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <BloodGroupBadge group={donor.bloodGroup} size="lg" />
                        <div>
                          <h3 className="font-heading text-base font-bold text-[#172B4D]">
                            {donor.displayName}
                          </h3>
                          <p className="flex items-center gap-1 text-xs text-[#667085]">
                            <MapPin className="h-3.5 w-3.5" />
                            {donor.neighborhood}, {donor.city}
                          </p>
                        </div>
                      </div>
                      <Badge tone={donor.availability === 'available' ? 'success' : 'warning'}>
                        {donor.availability}
                      </Badge>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#F2F4F7] pt-4 text-xs">
                      <div>
                        <p className="text-[#667085]">Verification</p>
                        <p className="mt-0.5 font-heading text-sm font-bold text-[#21966B]">
                          {donor.verified ? 'Verified Donor' : 'Pending'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#667085]">Median Response</p>
                        <p className="mt-0.5 font-heading text-sm font-bold text-[#172B4D]">
                          ~{donor.responseTimeMinutes} min
                        </p>
                      </div>
                    </div>
                  </Card>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'hospitals' && (
        loading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-44" />
            ))}
          </div>
        ) : hospitals.length === 0 ? (
          <EmptyState
            icon={<Building2 className="h-6 w-6" />}
            title="No hospitals registered"
            description="Partner hospitals verified by administrators will appear here."
          />
        ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {hospitals.map((hosp) => (
            <Card key={hosp.id} hoverable>
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1F3] text-[#C6283D]">
                  <Building2 className="h-5 w-5" />
                </div>
                <Badge tone={hosp.verified ? 'success' : 'warning'}>
                  <ShieldCheck className="h-3 w-3" />
                  {hosp.verified ? 'Verified Facility' : 'Pending Verification'}
                </Badge>
              </div>
              <h3 className="mt-4 font-heading text-base font-bold text-[#172B4D]">
                {hosp.name}
              </h3>
              <p className="mt-1 text-xs font-medium text-[#C6283D]">{hosp.accreditation}</p>

              <div className="mt-4 space-y-2 text-xs text-[#667085]">
                <p className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  {hosp.address}
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  {hosp.emergencyPhone}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#F2F4F7] pt-3.5 text-xs">
                <span className="font-semibold text-[#172B4D]">{hosp.code}</span>
                <span className="text-[#667085]">{hosp.activeBeds} active beds</span>
              </div>
            </Card>
          ))}
        </div>
        )
      )}

      {tab === 'blood_banks' && (
        loading ? (
          <div className="grid gap-5 md:grid-cols-2">
            {[1, 2].map((i) => (
              <Skeleton key={i} className="h-44" />
            ))}
          </div>
        ) : bloodBanks.length === 0 ? (
          <EmptyState
            icon={<Droplets className="h-6 w-6" />}
            title="No blood banks listed"
            description="Verified cold-chain blood banks will appear here once registered."
          />
        ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {bloodBanks.map((bank) => (
            <Card key={bank.id} hoverable>
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#21966B]">
                  <Droplets className="h-5 w-5" />
                </div>
                <Badge tone={bank.coldChainStatus === 'optimal' ? 'success' : 'warning'}>
                  <Thermometer className="h-3 w-3" />
                  {bank.temperatureCelsius}°C {bank.coldChainStatus}
                </Badge>
              </div>

              <h3 className="mt-4 font-heading text-lg font-bold text-[#172B4D]">
                {bank.name}
              </h3>
              <p className="mt-1 text-xs text-[#667085]">{bank.address}</p>

              <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#F7F8FC] p-3.5 text-xs">
                <div>
                  <p className="flex items-center gap-1.5 text-[#667085]">
                    <Clock className="h-3.5 w-3.5" />
                    Operating Hours
                  </p>
                  <p className="mt-1 font-semibold text-[#172B4D]">{bank.operatingHours}</p>
                </div>
                <div>
                  <p className="text-[#667085]">Storage Capacity</p>
                  <p className="mt-1 font-semibold text-[#172B4D]">
                    {bank.capacityUnits.toLocaleString()} units
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
        )
      )}
    </div>
  );
}

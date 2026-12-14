import { useCallback, useEffect, useState } from 'react';
import { Clock, Droplets, MapPin, Phone, ShieldCheck, Thermometer } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState, Skeleton } from '@/components/ui/EmptyState';
import { Input, Select } from '@/components/ui/FormField';
import { networkService } from '@/services/networkService';
import { ALL_BLOOD_GROUPS, type BloodBankWithStock } from '@/types/domain';

export function PatientBloodBankSearchPanel() {
  const [banks, setBanks] = useState<BloodBankWithStock[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');

  const loadBanks = useCallback(async () => {
    setLoading(true);
    try {
      const data = await networkService.listBloodBanksWithStock({
        query: query.trim() || undefined,
        bloodGroup: bloodGroup || undefined,
      });
      setBanks(data);
    } finally {
      setLoading(false);
    }
  }, [query, bloodGroup]);

  useEffect(() => {
    void loadBanks();
  }, [loadBanks]);

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title="Search Accredited Blood Banks"
          subtitle="Check verified blood bank locations, contact details, and live stock availability."
        />

        <div className="grid gap-3 sm:grid-cols-3">
          <Input
            label="Search Name or Location"
            placeholder="e.g., Metro, Boston, Cambridge..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Select
            label="Filter by Available Blood Group"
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
          <div className="flex items-end">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                setQuery('');
                setBloodGroup('');
              }}
            >
              Reset Search
            </Button>
          </div>
        </div>
      </Card>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      ) : banks.length === 0 ? (
        <EmptyState
          icon={<Droplets className="h-6 w-6" />}
          title="No matching blood banks"
          description="Try clearing your search query or blood group filter."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {banks.map((bank) => (
            <Card key={bank.id} hoverable>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading text-lg font-bold text-[#172B4D]">
                      {bank.name}
                    </h3>
                    <Badge tone={bank.verified ? 'success' : 'neutral'}>
                      <ShieldCheck className="h-3 w-3" />
                      {bank.verified ? 'Verified Bank' : 'Pending'}
                    </Badge>
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#667085]">
                    <MapPin className="h-3.5 w-3.5 text-[#C6283D]" />
                    {bank.address}
                  </p>
                </div>

                <Badge tone={bank.coldChainStatus === 'optimal' ? 'success' : 'warning'}>
                  <Thermometer className="h-3 w-3" />
                  {bank.temperatureCelsius}°C
                </Badge>
              </div>

              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 rounded-xl bg-[#F7F8FC] p-3 text-xs text-[#667085]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#172B4D]">
                  <Phone className="h-3.5 w-3.5 text-[#C6283D]" />
                  {bank.contactPhone}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  {bank.operatingHours}
                </span>
              </div>

              <div className="mt-4 border-t border-[#F2F4F7] pt-3.5">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-wider text-[#667085]">
                    Available Stock
                  </span>
                  <span className="font-semibold text-[#172B4D]">
                    {bank.totalUnitsAvailable} units total
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {bank.stock.map((unit) => (
                    <span
                      key={unit.id}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E9F2] bg-white px-2.5 py-1 text-xs font-semibold text-[#172B4D]"
                    >
                      <span className="font-heading font-extrabold text-[#C6283D]">
                        {unit.bloodGroup}
                      </span>
                      <span>{unit.unitsAvailable}u</span>
                    </span>
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

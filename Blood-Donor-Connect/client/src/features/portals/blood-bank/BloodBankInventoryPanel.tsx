import { useState, type FormEvent } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { Badge, BloodGroupBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/FormField';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import {
  ALL_BLOOD_GROUPS,
  type BatchStatus,
  type BloodBankGroupSummary,
  type BloodBatch,
  type BloodGroup,
} from '@/types/domain';

interface BloodBankInventoryPanelProps {
  bloodBankId: string;
  groupSummaries: BloodBankGroupSummary[];
  batches: BloodBatch[];
  onRefresh: () => void;
}

function batchStatusBadge(status: BatchStatus) {
  switch (status) {
    case 'healthy':
      return <Badge tone="success">Healthy</Badge>;
    case 'low':
      return <Badge tone="warning">Low Stock</Badge>;
    case 'critical':
      return <Badge tone="primary">Critical</Badge>;
    case 'expiring_soon':
      return <Badge tone="warning">Expiring Soon</Badge>;
    case 'expired':
      return <Badge tone="neutral">Expired / Discarded</Badge>;
  }
}

export function BloodBankInventoryPanel({
  bloodBankId,
  groupSummaries,
  batches,
  onRefresh,
}: BloodBankInventoryPanelProps) {
  const [filterGroup, setFilterGroup] = useState<string>('');
  const [addOpen, setAddOpen] = useState(false);
  const [editBatch, setEditBatch] = useState<BloodBatch | null>(null);
  const [editUnits, setEditUnits] = useState<number>(0);
  const [busy, setBusy] = useState(false);

  // Add stock form state
  const today = new Date().toISOString().slice(0, 10);
  const defaultExpiry = new Date(Date.now() + 42 * 86400_000).toISOString().slice(0, 10);
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O-');
  const [componentType, setComponentType] = useState('Packed RBCs');
  const [unitsAvailable, setUnitsAvailable] = useState(5);
  const [collectionDate, setCollectionDate] = useState(today);
  const [expiryDate, setExpiryDate] = useState(defaultExpiry);
  const [sourceNote, setSourceNote] = useState('');

  const { pushToast } = useToast();

  const filteredBatches = filterGroup
    ? batches.filter((b) => b.bloodGroup === filterGroup)
    : batches;

  function openAddForGroup(group?: BloodGroup) {
    if (group) setBloodGroup(group);
    setAddOpen(true);
  }

  async function handleAddStock(e: FormEvent) {
    e.preventDefault();
    if (unitsAvailable < 1) {
      pushToast('Units must be at least 1', 'error');
      return;
    }
    if (new Date(expiryDate).getTime() <= new Date(collectionDate).getTime()) {
      pushToast('Expiry date must be after collection date', 'error');
      return;
    }

    setBusy(true);
    try {
      const created = await networkService.addBloodBatch({
        bloodBankId,
        bloodGroup,
        componentType,
        unitsAvailable,
        collectionDate,
        expiryDate,
        sourceNote,
      });
      pushToast(`Added ${created.unitsAvailable} units (${created.batchCode})`, 'success');
      setAddOpen(false);
      setSourceNote('');
      onRefresh();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to add blood stock', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateBatch(e: FormEvent) {
    e.preventDefault();
    if (!editBatch) return;
    if (editUnits < 0) {
      pushToast('Stock cannot be negative', 'error');
      return;
    }

    setBusy(true);
    try {
      const updated = await networkService.updateBloodBatch(editBatch.id, editUnits);
      pushToast(`Updated batch ${updated.batchCode} to ${updated.unitsAvailable} units`, 'success');
      setEditBatch(null);
      onRefresh();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to update stock', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleDiscard(batch: BloodBatch) {
    setBusy(true);
    try {
      await networkService.discardBloodBatch(batch.id);
      pushToast(`Batch ${batch.batchCode} discarded and removed from active stock`, 'info');
      onRefresh();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to discard batch', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* 2. Blood-Group-Wise Stock Cards */}
      <Card>
        <CardHeader
          title="Blood-Group-Wise Stock Overview"
          subtitle="Click any group to filter batches or add fresh screened units."
          action={
            <div className="flex flex-wrap gap-2">
              {filterGroup && (
                <Button size="sm" variant="ghost" onClick={() => setFilterGroup('')}>
                  Show All Groups
                </Button>
              )}
              <Button
                size="sm"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => openAddForGroup()}
              >
                Add Blood Stock
              </Button>
            </div>
          }
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {groupSummaries.map((group) => {
            const selected = filterGroup === group.bloodGroup;
            return (
              <div
                key={group.bloodGroup}
                onClick={() =>
                  setFilterGroup(selected ? '' : group.bloodGroup)
                }
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setFilterGroup(selected ? '' : group.bloodGroup);
                  }
                }}
                className={`cursor-pointer rounded-2xl border p-3.5 text-center transition ${
                  selected
                    ? 'border-[#C6283D] bg-[#FFF1F3]/40 ring-2 ring-[#C6283D]/15'
                    : 'border-[#E6E9F2] bg-white hover:border-[#D0D5DD]'
                }`}
              >
                <div className="flex justify-center">
                  <BloodGroupBadge group={group.bloodGroup} size="md" />
                </div>
                <p className="mt-2.5 font-heading text-2xl font-extrabold text-[#172B4D]">
                  {group.unitsAvailable}
                </p>
                <p className="text-[11px] text-[#667085]">units</p>
                <div className="mt-2">
                  <Badge
                    tone={
                      group.status === 'critical'
                        ? 'primary'
                        : group.status === 'low'
                        ? 'warning'
                        : 'success'
                    }
                  >
                    {group.status}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 3. Batch Inventory Table */}
      <Card>
        <CardHeader
          title="Unit &amp; Batch Inventory Table"
          subtitle="Tracks collection dates, expiry windows, and prevents negative stock adjustments."
          action={
            <Select
              label=""
              value={filterGroup}
              onChange={(e) => setFilterGroup(e.target.value)}
              aria-label="Filter inventory table by blood group"
            >
              <option value="">All Blood Groups</option>
              {ALL_BLOOD_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </Select>
          }
        />

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E6E9F2] text-xs font-bold uppercase tracking-wider text-[#667085]">
                <th className="py-3 pr-4">Blood Group</th>
                <th className="py-3 pr-4">Batch / Component</th>
                <th className="py-3 pr-4">Units Available</th>
                <th className="py-3 pr-4">Collection Date</th>
                <th className="py-3 pr-4">Expiry Date</th>
                <th className="py-3 pr-4">Stock Status</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F4F7]">
              {filteredBatches.map((batch) => (
                <tr key={batch.id} className="transition hover:bg-[#F7F8FC]/60">
                  <td className="py-3.5 pr-4">
                    <BloodGroupBadge group={batch.bloodGroup} size="sm" />
                  </td>
                  <td className="py-3.5 pr-4">
                    <p className="font-heading text-xs font-bold text-[#172B4D]">
                      {batch.batchCode}
                    </p>
                    <p className="text-[11px] text-[#667085]">{batch.componentType}</p>
                  </td>
                  <td className="py-3.5 pr-4 font-heading text-sm font-extrabold text-[#172B4D]">
                    {batch.unitsAvailable}
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-[#667085]">
                    {batch.collectionDate}
                  </td>
                  <td className="py-3.5 pr-4 text-xs">
                    <span className="font-semibold text-[#172B4D]">{batch.expiryDate}</span>
                    <span className="ml-1.5 text-[11px] text-[#667085]">
                      ({batch.daysUntilExpiry > 0 ? `${batch.daysUntilExpiry}d left` : 'Expired'})
                    </span>
                  </td>
                  <td className="py-3.5 pr-4">{batchStatusBadge(batch.status)}</td>
                  <td className="py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                        onClick={() => {
                          setEditBatch(batch);
                          setEditUnits(batch.unitsAvailable);
                        }}
                      >
                        Update
                      </Button>
                      {batch.unitsAvailable > 0 && batch.daysUntilExpiry <= 7 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busy}
                          onClick={() => void handleDiscard(batch)}
                          aria-label={`Discard batch ${batch.batchCode}`}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[#C6283D]" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add Stock Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Blood Stock Batch"
        subtitle="Logs a screened component batch and records the entry in activity history."
      >
        <form onSubmit={(e) => void handleAddStock(e)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Blood Group"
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
              label="Units to Add"
              type="number"
              min={1}
              max={200}
              value={unitsAvailable}
              onChange={(e) => setUnitsAvailable(Number(e.target.value))}
              required
            />
          </div>

          <Select
            label="Component Type"
            value={componentType}
            onChange={(e) => setComponentType(e.target.value)}
          >
            <option value="Packed RBCs">Packed RBCs</option>
            <option value="Leukoreduced RBCs">Leukoreduced RBCs</option>
            <option value="Platelets">Platelets</option>
            <option value="Fresh Frozen Plasma">Fresh Frozen Plasma</option>
            <option value="Whole Blood">Whole Blood</option>
          </Select>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Collection Date"
              type="date"
              value={collectionDate}
              onChange={(e) => setCollectionDate(e.target.value)}
              required
            />
            <Input
              label="Expiry Date"
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              required
            />
          </div>

          <Input
            label="Source / Drive Note"
            placeholder="e.g., Community Drive or Walk-in Screening"
            value={sourceNote}
            onChange={(e) => setSourceNote(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={busy}>
              Add to Inventory
            </Button>
          </div>
        </form>
      </Modal>

      {/* Update Stock Modal */}
      <Modal
        open={Boolean(editBatch)}
        onClose={() => setEditBatch(null)}
        title={`Update Batch ${editBatch?.batchCode ?? ''}`}
        subtitle={
          editBatch
            ? `${editBatch.bloodGroup} · ${editBatch.componentType} · Expires ${editBatch.expiryDate}`
            : undefined
        }
      >
        <form onSubmit={(e) => void handleUpdateBatch(e)} className="space-y-4">
          <Input
            label="Available Units (Non-Negative)"
            type="number"
            min={0}
            max={500}
            value={editUnits}
            onChange={(e) => setEditUnits(Math.max(0, Number(e.target.value)))}
            hint="Setting units below 0 is blocked to protect inventory integrity."
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setEditBatch(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={busy}>
              Save Stock Adjustment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

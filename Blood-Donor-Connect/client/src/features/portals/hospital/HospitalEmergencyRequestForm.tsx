import { useState, type FormEvent } from 'react';
import { AlertCircle, Building2, PlusCircle, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input, Select, Textarea } from '@/components/ui/FormField';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import {
  ALL_BLOOD_GROUPS,
  type BloodGroup,
  type Hospital,
  type UrgencyLevel,
} from '@/types/domain';

interface HospitalEmergencyRequestFormProps {
  hospital: Hospital;
  onCreated: () => void;
}

export function HospitalEmergencyRequestForm({
  hospital,
  onCreated,
}: HospitalEmergencyRequestFormProps) {
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O-');
  const [patientName, setPatientName] = useState('');
  const [patientCaseRef, setPatientCaseRef] = useState('');
  const [unitsNeeded, setUnitsNeeded] = useState(2);
  const [urgency, setUrgency] = useState<UrgencyLevel>('critical');
  const [requiredDate, setRequiredDate] = useState(new Date().toISOString().slice(0, 10));
  const [clinicalNote, setClinicalNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { pushToast } = useToast();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (patientName.trim().length < 2) {
      setErrorMsg('Please enter a patient identifier or clinical case name.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await networkService.createRequest({
        patientName: patientName.trim(),
        patientCaseRef: patientCaseRef.trim() || undefined,
        requesterRole: 'hospital',
        hospitalId: hospital.id,
        hospitalName: hospital.name,
        hospitalAddress: hospital.address,
        city: hospital.city,
        requiredDate,
        contactNumber: hospital.emergencyPhone,
        bloodGroup,
        unitsNeeded,
        urgency,
        clinicalNote: clinicalNote.trim(),
      });
      pushToast(`Emergency request ${created.code} issued for ${created.bloodGroup}`, 'success');
      setPatientName('');
      setPatientCaseRef('');
      setClinicalNote('');
      onCreated();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create emergency request';
      setErrorMsg(msg);
      pushToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader
        title="Create Emergency Blood Request"
        subtitle="Rapid trauma & surgical dispatch form pre-filled with your accredited facility location."
      />

      {!hospital.verified && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-3 text-xs text-[#92400E]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            This hospital is pending Administrator verification. Requests are flagged for coordinator review.
          </span>
        </div>
      )}

      {errorMsg && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#FECDD3] bg-[#FFF1F3] px-3.5 py-3 text-xs font-medium text-[#C6283D]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
        {/* Fast Blood Group Picker */}
        <div>
          <label className="mb-2 block text-xs font-semibold text-[#172B4D]">
            Required Blood Group
          </label>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {ALL_BLOOD_GROUPS.map((group) => {
              const active = bloodGroup === group;
              return (
                <button
                  key={group}
                  type="button"
                  onClick={() => setBloodGroup(group)}
                  className={`h-11 rounded-xl border font-heading text-sm font-extrabold transition ${
                    active
                      ? 'border-[#C6283D] bg-[#C6283D] text-white shadow-sm'
                      : 'border-[#E6E9F2] bg-white text-[#172B4D] hover:border-[#FECDD3] hover:bg-[#FFF1F3]'
                  }`}
                >
                  {group}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Patient Name / Clinical Case"
            placeholder="e.g., OR Trauma Case #412"
            value={patientName}
            onChange={(e) => setPatientName(e.target.value)}
            required
          />
          <Input
            label="Patient Case Reference / Ward ID"
            placeholder="e.g., OR-3 / MRN-88412"
            value={patientCaseRef}
            onChange={(e) => setPatientCaseRef(e.target.value)}
            hint="Internal reference for hospital blood bank coordination"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Required Units"
            type="number"
            min={1}
            max={20}
            value={unitsNeeded}
            onChange={(e) => setUnitsNeeded(Number(e.target.value))}
            required
          />
          <Select
            label="Urgency Level"
            value={urgency}
            onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
          >
            <option value="critical">Critical (Immediate OR / Trauma)</option>
            <option value="urgent">Urgent (&lt; 4 hours)</option>
            <option value="standard">Standard Scheduled</option>
          </Select>
          <Input
            label="Required Date"
            type="date"
            value={requiredDate}
            onChange={(e) => setRequiredDate(e.target.value)}
            required
          />
        </div>

        <div className="rounded-xl border border-[#E6E9F2] bg-[#F7F8FC] p-3.5 text-xs text-[#667085]">
          <div className="flex items-center gap-2 font-semibold text-[#172B4D]">
            <Building2 className="h-4 w-4 text-[#C6283D]" />
            <span>
              Dispatch Location: {hospital.name} — {hospital.address}, {hospital.city}
            </span>
          </div>
          <p className="mt-1">Emergency Desk Phone: {hospital.emergencyPhone}</p>
        </div>

        <Textarea
          label="Clinical &amp; Cross-Match Notes"
          placeholder="Component requirements (e.g., leukoreduced packed RBCs, CMV-negative, irradiated)..."
          value={clinicalNote}
          onChange={(e) => setClinicalNote(e.target.value)}
        />

        <div className="flex justify-end">
          <Button
            type="submit"
            size="lg"
            isLoading={submitting}
            leftIcon={<PlusCircle className="h-4 w-4" />}
          >
            Issue Emergency Blood Request
          </Button>
        </div>
      </form>
    </Card>
  );
}

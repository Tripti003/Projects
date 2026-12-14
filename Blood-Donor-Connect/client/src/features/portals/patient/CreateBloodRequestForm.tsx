import { useState, type FormEvent } from 'react';
import { AlertCircle, Info, PlusCircle } from 'lucide-react';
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

interface CreateBloodRequestFormProps {
  defaultName: string;
  defaultPhone: string;
  defaultCity: string;
  hospitals: Hospital[];
  onCreated: () => void;
}

export function CreateBloodRequestForm({
  defaultName,
  defaultPhone,
  defaultCity,
  hospitals,
  onCreated,
}: CreateBloodRequestFormProps) {
  const [patientName, setPatientName] = useState(defaultName);
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O+');
  const [unitsNeeded, setUnitsNeeded] = useState(2);
  const [hospitalId, setHospitalId] = useState(hospitals[0]?.id ?? '');
  const [hospitalName, setHospitalName] = useState(hospitals[0]?.name ?? '');
  const [hospitalAddress, setHospitalAddress] = useState(hospitals[0]?.address ?? '');
  const [city, setCity] = useState(hospitals[0]?.city ?? defaultCity);
  const [pinCode, setPinCode] = useState('02116');
  const [requiredDate, setRequiredDate] = useState(new Date().toISOString().slice(0, 10));
  const [urgency, setUrgency] = useState<UrgencyLevel>('urgent');
  const [contactNumber, setContactNumber] = useState(defaultPhone);
  const [clinicalNote, setClinicalNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { pushToast } = useToast();

  function handlePresetHospital(nextId: string) {
    setHospitalId(nextId);
    const match = hospitals.find((h) => h.id === nextId);
    if (match) {
      setHospitalName(match.name);
      setHospitalAddress(match.address);
      setCity(match.city);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (patientName.trim().length < 2) {
      setErrorMsg('Please enter the patient name.');
      return;
    }
    if (hospitalName.trim().length < 2 || hospitalAddress.trim().length < 3) {
      setErrorMsg('Please enter the hospital name and address.');
      return;
    }
    if (contactNumber.trim().length < 7) {
      setErrorMsg('Please provide a valid emergency contact number.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await networkService.createRequest({
        patientName: patientName.trim(),
        requesterRole: 'patient',
        hospitalId: hospitalId || undefined,
        hospitalName: hospitalName.trim(),
        hospitalAddress: hospitalAddress.trim(),
        city: city.trim(),
        pinCode: pinCode.trim(),
        requiredDate,
        contactNumber: contactNumber.trim(),
        bloodGroup,
        unitsNeeded,
        urgency,
        clinicalNote: clinicalNote.trim(),
      });
      pushToast(`Blood request ${created.code} submitted — searching donors now`, 'success');
      setClinicalNote('');
      onCreated();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit blood request';
      setErrorMsg(msg);
      pushToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader
        title="Create Blood Request"
        subtitle="Designed for quick submission during emergencies. Required fields take under 60 seconds."
      />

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
            Select Required Blood Group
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

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Patient Name"
            placeholder="Full name of patient"
            value={patientName}
            onChange={(e) => setPatientName(e.target.value)}
            required
          />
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
            <option value="critical">Critical (Immediate Emergency)</option>
            <option value="urgent">Urgent (Within Hours)</option>
            <option value="standard">Standard (Scheduled Care)</option>
          </Select>
        </div>

        {hospitals.length > 0 && (
          <Select
            label="Quick-Fill Partner Hospital (Optional)"
            value={hospitalId}
            onChange={(e) => handlePresetHospital(e.target.value)}
          >
            <option value="">Custom hospital entry</option>
            {hospitals.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name} ({h.city})
              </option>
            ))}
          </Select>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Hospital Name"
            placeholder="e.g., St. Jude Metropolitan Medical Center"
            value={hospitalName}
            onChange={(e) => setHospitalName(e.target.value)}
            required
          />
          <Input
            label="Hospital Address"
            placeholder="Street address & ward/wing"
            value={hospitalAddress}
            onChange={(e) => setHospitalAddress(e.target.value)}
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <Input
            label="City"
            placeholder="Boston"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            required
          />
          <Input
            label="PIN / Postal Code"
            placeholder="02116"
            value={pinCode}
            onChange={(e) => setPinCode(e.target.value)}
            required
          />
          <Input
            label="Required Date"
            type="date"
            value={requiredDate}
            onChange={(e) => setRequiredDate(e.target.value)}
            required
          />
          <Input
            label="Contact Number"
            placeholder="+1 (617) 555-0131"
            value={contactNumber}
            onChange={(e) => setContactNumber(e.target.value)}
            required
          />
        </div>

        <Textarea
          label="Additional Information"
          placeholder="Ward / ICU bed number, component type (packed RBCs, platelets), or doctor instructions..."
          value={clinicalNote}
          onChange={(e) => setClinicalNote(e.target.value)}
        />

        <div className="flex items-start gap-2.5 rounded-xl bg-[#F7F8FC] p-3.5 text-xs leading-relaxed text-[#667085]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#172B4D]" />
          <span>
            Submitting this request notifies compatible verified donors and nearby blood banks.{' '}
            <strong className="text-[#172B4D]">
              Actual blood compatibility and transfusion decisions must be verified by medical professionals.
            </strong>
          </span>
        </div>

        <div className="flex justify-end">
          <Button
            type="submit"
            size="lg"
            isLoading={submitting}
            leftIcon={<PlusCircle className="h-4 w-4" />}
          >
            Submit Blood Request
          </Button>
        </div>
      </form>
    </Card>
  );
}

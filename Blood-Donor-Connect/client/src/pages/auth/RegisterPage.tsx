import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Droplets,
  HeartHandshake,
  ShieldAlert,
  Stethoscope,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input, PasswordInput, Select } from '@/components/ui/FormField';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  ALL_BLOOD_GROUPS,
  type BloodGroup,
  type DonorAvailability,
  type PublicRegisterRole,
  type RegisterPayload,
} from '@/types/domain';
import { AuthShell } from './AuthShell';

const PUBLIC_ROLE_TABS: Array<{
  role: PublicRegisterRole;
  label: string;
  icon: typeof HeartHandshake;
  blurb: string;
}> = [
  {
    role: 'donor',
    label: 'Donor',
    icon: HeartHandshake,
    blurb: 'Voluntary blood donor with eligibility & availability tracking',
  },
  {
    role: 'patient',
    label: 'Patient / Requester',
    icon: Users,
    blurb: 'Request compatible blood and track hospital fulfillment',
  },
  {
    role: 'hospital',
    label: 'Hospital',
    icon: Stethoscope,
    blurb: 'Accredited hospital issuing emergency & surgical blood orders',
  },
  {
    role: 'blood_bank',
    label: 'Blood Bank Staff',
    icon: Droplets,
    blurb: 'Licensed bank managing component inventory & cold-chain dispatch',
  },
];

function computeAgeFromDob(dob: string): number | null {
  if (!dob) return null;
  const parsed = new Date(dob);
  if (Number.isNaN(parsed.getTime())) return null;
  const diff = Date.now() - parsed.getTime();
  return Math.floor(diff / (365.25 * 86400_000));
}

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role') as PublicRegisterRole | null;

  const [role, setRole] = useState<PublicRegisterRole>(
    roleParam && PUBLIC_ROLE_TABS.some((t) => t.role === roleParam) ? roleParam : 'donor'
  );

  // Common fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  // Donor fields
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O+');
  const [dateOfBirth, setDateOfBirth] = useState('1996-05-14');
  const [gender, setGender] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [availability, setAvailability] = useState<DonorAvailability>('available');

  // Patient fields
  const [location, setLocation] = useState('');

  // Hospital / Blood Bank fields
  const [organizationName, setOrganizationName] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [facilityAddress, setFacilityAddress] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (roleParam && PUBLIC_ROLE_TABS.some((t) => t.role === roleParam)) {
      setRole(roleParam);
    }
  }, [roleParam]);

  const donorAge = computeAgeFromDob(dateOfBirth);

  function validate(): boolean {
    const errors: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Enter a valid email address';
    }
    if (phone.trim().length < 7) {
      errors.phone = 'Enter a valid phone number';
    }
    if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters';
    }

    if (role === 'donor') {
      if (fullName.trim().length < 2) errors.fullName = 'Full name is required';
      if (!dateOfBirth) {
        errors.dateOfBirth = 'Date of birth is required';
      } else if (donorAge !== null && (donorAge < 18 || donorAge > 65)) {
        errors.dateOfBirth = 'Donors must be between 18 and 65 years old';
      }
      if (address.trim().length < 4) errors.address = 'Street address is required';
      if (city.trim().length < 2) errors.city = 'City is required';
      if (pinCode.trim().length < 4) errors.pinCode = 'PIN / postal code is required';
    } else if (role === 'patient') {
      if (fullName.trim().length < 2) errors.fullName = 'Full name is required';
      if (location.trim().length < 2) errors.location = 'Location is required';
    } else if (role === 'hospital') {
      if (organizationName.trim().length < 3) errors.organizationName = 'Hospital name is required';
      if (registrationNumber.trim().length < 3) {
        errors.registrationNumber = 'Registration details are required';
      }
      if (contactPerson.trim().length < 2) errors.contactPerson = 'Contact person is required';
      if (facilityAddress.trim().length < 4) errors.facilityAddress = 'Address is required';
    } else if (role === 'blood_bank') {
      if (organizationName.trim().length < 3) errors.organizationName = 'Blood bank name is required';
      if (registrationNumber.trim().length < 3) {
        errors.registrationNumber = 'Registration number is required';
      }
      if (contactPerson.trim().length < 2) errors.contactPerson = 'Contact person is required';
      if (facilityAddress.trim().length < 4) errors.facilityAddress = 'Address is required';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;

    let payload: RegisterPayload;
    if (role === 'donor') {
      payload = {
        role: 'donor',
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        bloodGroup,
        dateOfBirth,
        gender: gender || undefined,
        address: address.trim(),
        city: city.trim(),
        pinCode: pinCode.trim(),
        availability,
      };
    } else if (role === 'patient') {
      payload = {
        role: 'patient',
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        location: location.trim(),
      };
    } else if (role === 'hospital') {
      payload = {
        role: 'hospital',
        hospitalName: organizationName.trim(),
        registrationDetails: registrationNumber.trim(),
        contactPerson: contactPerson.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: facilityAddress.trim(),
        password,
      };
    } else {
      payload = {
        role: 'blood_bank',
        bloodBankName: organizationName.trim(),
        registrationNumber: registrationNumber.trim(),
        contactPerson: contactPerson.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: facilityAddress.trim(),
        password,
      };
    }

    setLoading(true);
    try {
      const challenge = await register(payload);
      pushToast('Registration submitted! Verify your 6-digit OTP to activate.', 'success');
      navigate('/verify-otp', {
        state: {
          email: challenge.email,
          role: challenge.role,
          deliveryConfigured: challenge.deliveryConfigured,
          deliveryNotice: challenge.deliveryNotice,
          devOtpPreview: challenge.devOtpPreview,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed';
      setFormError(msg);
      pushToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Create your Blood Donor Connect account"
      subtitle="Select your stakeholder role below. Every registered account requires 6-digit OTP verification before activation."
      asideExtra={
        <div className="space-y-3">
          <div className="rounded-2xl border border-[#E6E9F2] bg-white p-4 shadow-xs">
            <p className="font-heading text-xs font-bold uppercase tracking-wider text-[#172B4D]">
              Selected Role
            </p>
            <p className="mt-1 text-sm font-bold text-[#C6283D]">
              {PUBLIC_ROLE_TABS.find((t) => t.role === role)?.label}
            </p>
            <p className="mt-1 text-xs text-[#667085]">
              {PUBLIC_ROLE_TABS.find((t) => t.role === role)?.blurb}
            </p>
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-xs text-[#92400E]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>Administrator Policy:</strong> Admin accounts cannot be created via public
              registration and are provisioned exclusively by network governance.
            </span>
          </div>
        </div>
      }
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#F2F4F7] pb-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-[#172B4D]">
            Role-Based Registration
          </h2>
          <p className="text-xs text-[#667085]">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#C6283D] hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </div>

      {/* Role Selector */}
      <div className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {PUBLIC_ROLE_TABS.map((item) => {
          const Icon = item.icon;
          const active = role === item.role;
          return (
            <button
              key={item.role}
              type="button"
              onClick={() => {
                setRole(item.role);
                setFieldErrors({});
                setFormError('');
              }}
              className={`flex flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition ${
                active
                  ? 'border-[#C6283D] bg-[#FFF1F3] text-[#C6283D]'
                  : 'border-[#E6E9F2] bg-white text-[#667085] hover:border-[#D0D5DD] hover:text-[#172B4D]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="font-heading text-xs font-bold leading-tight">{item.label}</span>
            </button>
          );
        })}
      </div>

      {formError && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#FECDD3] bg-[#FFF1F3] px-3.5 py-3 text-xs font-medium text-[#C6283D]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {/* DONOR FIELDS */}
        {role === 'donor' && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Full Name"
                placeholder="e.g., Elena Vance"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                error={fieldErrors.fullName}
                required
              />
              <Input
                label="Email Address"
                type="email"
                placeholder="elena@example.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={fieldErrors.email}
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Phone Number"
                placeholder="+1 (617) 555-0190"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                error={fieldErrors.phone}
                required
              />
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
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                label="Date of Birth"
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                hint={donorAge !== null ? `Age: ${donorAge} years` : undefined}
                error={fieldErrors.dateOfBirth}
                required
              />
              <Select
                label="Gender (Optional)"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
              >
                <option value="">Prefer not to say</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Non-binary">Non-binary</option>
              </Select>
              <Select
                label="Availability Status"
                value={availability}
                onChange={(e) => setAvailability(e.target.value as DonorAvailability)}
              >
                <option value="available">Available</option>
                <option value="cooldown">In Cooldown</option>
                <option value="unavailable">Unavailable</option>
              </Select>
            </div>

            <Input
              label="Street Address"
              placeholder="210 Newbury Street, Apt 4B"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              error={fieldErrors.address}
              required
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="City"
                placeholder="Boston"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                error={fieldErrors.city}
                required
              />
              <Input
                label="PIN / Postal Code"
                placeholder="02116"
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                error={fieldErrors.pinCode}
                required
              />
            </div>
          </>
        )}

        {/* PATIENT FIELDS */}
        {role === 'patient' && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Full Name"
                placeholder="e.g., Marcus Holloway"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                error={fieldErrors.fullName}
                required
              />
              <Input
                label="Email Address"
                type="email"
                placeholder="patient@example.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={fieldErrors.email}
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Phone Number"
                placeholder="+1 (617) 555-0131"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                error={fieldErrors.phone}
                required
              />
              <Input
                label="Location (City / Neighborhood)"
                placeholder="Back Bay, Boston"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                error={fieldErrors.location}
                required
              />
            </div>
          </>
        )}

        {/* HOSPITAL & BLOOD BANK FIELDS */}
        {(role === 'hospital' || role === 'blood_bank') && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label={role === 'hospital' ? 'Hospital Name' : 'Blood Bank Name'}
                placeholder={
                  role === 'hospital'
                    ? 'e.g., St. Jude Medical Center'
                    : 'e.g., Metro Central Blood Hub'
                }
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                error={fieldErrors.organizationName}
                required
              />
              <Input
                label={role === 'hospital' ? 'Registration Details' : 'Registration Number'}
                placeholder={
                  role === 'hospital'
                    ? 'e.g., HOSP-LIC-84920 (Level-1 Trauma)'
                    : 'e.g., BB-REG-20491'
                }
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                error={fieldErrors.registrationNumber}
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Contact Person"
                placeholder="e.g., Dr. Priya Nair"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                error={fieldErrors.contactPerson}
                required
              />
              <Input
                label="Official Email"
                type="email"
                placeholder="dispatch@facility.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={fieldErrors.email}
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Phone Number"
                placeholder="+1 (617) 555-0142"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                error={fieldErrors.phone}
                required
              />
              <Input
                label="Facility Address"
                placeholder="420 Commonwealth Ave, Boston"
                value={facilityAddress}
                onChange={(e) => setFacilityAddress(e.target.value)}
                error={fieldErrors.facilityAddress}
                required
              />
            </div>
          </>
        )}

        <PasswordInput
          label="Account Password"
          placeholder="Minimum 8 characters"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
          hint="Use at least 8 characters with letters and numbers."
          required
        />

        <Button type="submit" size="lg" className="w-full" isLoading={loading}>
          Create Account &amp; Send Verification OTP
        </Button>
      </form>
    </AuthShell>
  );
}

import { useState } from 'react';
import {
  Link,
  NavLink,
  Outlet,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  CalendarCheck2,
  ClipboardList,
  Droplets,
  FileSpreadsheet,
  HeartHandshake,
  History,
  Hourglass,
  LayoutDashboard,
  LogOut,
  Menu,
  PackagePlus,
  PlusCircle,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { BrandLogoMark } from '@/components/illustrations/HealthcareIllustrations';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ROLE_LABELS, type UserRole } from '@/types/domain';

const PORTAL_NAV: Array<{
  role: UserRole;
  label: string;
  to: string;
  icon: typeof HeartHandshake;
}> = [
  { role: 'donor', label: 'Donor Portal', to: '/portal/donor', icon: HeartHandshake },
  { role: 'patient', label: 'Patient Portal', to: '/portal/patient', icon: Users },
  { role: 'hospital', label: 'Hospital Desk', to: '/portal/hospital', icon: Stethoscope },
  { role: 'blood_bank', label: 'Blood Bank Ops', to: '/portal/blood_bank', icon: Droplets },
  { role: 'admin', label: 'Admin Console', to: '/portal/admin', icon: Shield },
];

const DONOR_SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'profile', label: 'My Profile', icon: UserCircle2 },
  { id: 'requests', label: 'Blood Requests', icon: Activity },
  { id: 'history', label: 'Donation History', icon: History },
  { id: 'eligibility', label: 'Eligibility Status', icon: CalendarCheck2 },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const;

const PATIENT_SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'create', label: 'Create Blood Request', icon: PlusCircle },
  { id: 'donors', label: 'Find Donors', icon: Search },
  { id: 'blood_banks', label: 'Blood Banks', icon: Droplets },
  { id: 'requests', label: 'My Requests', icon: ClipboardList },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profile', label: 'Profile', icon: UserCircle2 },
] as const;

const BLOOD_BANK_SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'inventory', label: 'Blood Inventory', icon: Droplets },
  { id: 'manage_donations', label: 'Manage Donations', icon: PackagePlus },
  { id: 'requests', label: 'Blood Requests', icon: ClipboardList },
  { id: 'records', label: 'Donation Records', icon: FileSpreadsheet },
  { id: 'expiry', label: 'Expiry Management', icon: Hourglass },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'profile', label: 'Profile', icon: UserCircle2 },
] as const;

const HOSPITAL_SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'create', label: 'Emergency Request', icon: PlusCircle },
  { id: 'requests', label: 'Track Requests', icon: ClipboardList },
  { id: 'donors', label: 'Compatible Donors', icon: Search },
  { id: 'blood_banks', label: 'Blood Banks & Stock', icon: Droplets },
  { id: 'responses', label: 'Donor Responses', icon: HeartHandshake },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profile', label: 'Hospital Profile', icon: Stethoscope },
] as const;

const ADMIN_SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'User Management', icon: Users },
  { id: 'donors', label: 'Donor Management', icon: HeartHandshake },
  { id: 'patients', label: 'Patient Management', icon: UserCheck },
  { id: 'hospitals', label: 'Hospital Management', icon: Building2 },
  { id: 'blood_banks', label: 'Blood Bank Management', icon: Droplets },
  { id: 'requests', label: 'Blood Requests', icon: ClipboardList },
  { id: 'verifications', label: 'Verification Requests', icon: ShieldCheck },
  { id: 'reports', label: 'Reports and Analytics', icon: BarChart3 },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const;

export function PortalLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, switchDemoRole, logout } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const { role } = useParams();
  const [searchParams] = useSearchParams();

  const activeRole = (role as UserRole | undefined) || user?.role || 'donor';
  const activeSection = searchParams.get('section') || 'overview';

  async function handleRoleSwitch(nextRole: UserRole) {
    try {
      await switchDemoRole(nextRole);
      navigate(`/portal/${nextRole}`);
      pushToast(`Switched workspace view to ${ROLE_LABELS[nextRole]}`, 'success');
    } catch {
      navigate(`/portal/${nextRole}`);
    }
  }

  const isDemoAccount =
    import.meta.env.DEV &&
    Boolean(
      user?.email &&
        (user.email.endsWith('@bloodconnect.org') ||
          user.email.endsWith('@stjudemed.org') ||
          user.email.endsWith('@metrobloodhub.org'))
    );

  function handleLogout() {
    logout();
    setSidebarOpen(false);
    navigate('/login');
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <Link to="/" className="mb-6 flex items-center gap-3 px-2 pr-8">
          <BrandLogoMark className="h-9 w-9 shrink-0" />
          <div>
            <span className="block font-heading text-sm font-extrabold text-[#172B4D]">
              BLOOD DONOR CONNECT
            </span>
            <span className="block text-[11px] font-medium text-[#667085]">
              {activeRole === 'donor'
                ? 'Donor Care Suite'
                : activeRole === 'patient'
                ? 'Patient Emergency Desk'
                : activeRole === 'blood_bank'
                ? 'Cold-Chain & Inventory Ops'
                : activeRole === 'hospital'
                ? 'Hospital Trauma & OR Desk'
                : 'Enterprise Governance Console'}
            </span>
          </div>
        </Link>

        {activeRole === 'donor' ||
        activeRole === 'patient' ||
        activeRole === 'blood_bank' ||
        activeRole === 'hospital' ||
        activeRole === 'admin' ? (
          <>
            <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-[#98A2B3]">
              {activeRole === 'donor'
                ? 'Donor Navigation'
                : activeRole === 'patient'
                ? 'Patient Navigation'
                : activeRole === 'blood_bank'
                ? 'Blood Bank Navigation'
                : activeRole === 'hospital'
                ? 'Hospital Navigation'
                : 'Admin Governance'}
            </p>
            <nav
              className="space-y-1"
              aria-label={`${ROLE_LABELS[activeRole]} dashboard sidebar`}
            >
              {(activeRole === 'donor'
                ? DONOR_SIDEBAR_ITEMS
                : activeRole === 'patient'
                ? PATIENT_SIDEBAR_ITEMS
                : activeRole === 'blood_bank'
                ? BLOOD_BANK_SIDEBAR_ITEMS
                : activeRole === 'hospital'
                ? HOSPITAL_SIDEBAR_ITEMS
                : ADMIN_SIDEBAR_ITEMS
              ).map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <Link
                    key={item.id}
                    to={`/portal/${activeRole}?section=${item.id}`}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                      active
                        ? 'bg-[#FFF1F3] text-[#C6283D]'
                        : 'text-[#667085] hover:bg-[#F7F8FC] hover:text-[#172B4D]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-[#667085] transition hover:bg-[#FFF1F3] hover:text-[#C6283D]"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span>Logout</span>
              </button>
            </nav>
          </>
        ) : (
          <>
            <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-[#98A2B3]">
              Authorized Workspace
            </p>
            <nav className="space-y-1">
              {PORTAL_NAV.filter((item) => item.role === activeRole).map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.role}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className="flex items-center gap-3 rounded-xl bg-[#FFF1F3] px-3 py-2.5 text-sm font-semibold text-[#C6283D]"
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </>
        )}

        <p className="mb-2 mt-6 px-3 text-[11px] font-bold uppercase tracking-wider text-[#98A2B3]">
          Public Network
        </p>
        <nav className="space-y-1">
          <Link
            to="/requests"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#667085] hover:bg-[#F7F8FC] hover:text-[#172B4D]"
          >
            <Activity className="h-4 w-4 shrink-0" />
            <span>Urgent Requests</span>
          </Link>
          <Link
            to="/directory"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#667085] hover:bg-[#F7F8FC] hover:text-[#172B4D]"
          >
            <Building2 className="h-4 w-4 shrink-0" />
            <span>Directory &amp; Banks</span>
          </Link>
          <Link
            to="/"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#667085] hover:bg-[#F7F8FC] hover:text-[#172B4D]"
          >
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            <span>Landing Overview</span>
          </Link>
        </nav>
      </div>

      <div className="rounded-2xl border border-[#E6E9F2] bg-[#F7F8FC] p-3.5">
        <p className="text-xs font-bold text-[#172B4D]">
          {user ? user.fullName : 'Guest Preview Session'}
        </p>
        <p className="mt-0.5 text-[11px] text-[#667085]">
          {user ? `${ROLE_LABELS[user.role]} · ${user.city}` : 'Select a role above to interact'}
        </p>
        {user &&
          activeRole !== 'donor' &&
          activeRole !== 'patient' &&
          activeRole !== 'blood_bank' &&
          activeRole !== 'hospital' &&
          activeRole !== 'admin' && (
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#C6283D] hover:underline"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F8FC]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-68 shrink-0 border-r border-[#E6E9F2] bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#172B4D]/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-[#667085] hover:bg-[#F7F8FC]"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[#E6E9F2] bg-white/95 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-xl p-2 text-[#172B4D] hover:bg-[#F7F8FC] lg:hidden"
                aria-label="Open sidebar"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="font-heading text-base font-extrabold text-[#172B4D] sm:text-lg">
                  {ROLE_LABELS[activeRole]} Dashboard
                </h1>
                <p className="text-xs text-[#667085]">
                  Every Drop Connects a Life — Real-time coordination portal
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {(activeRole === 'donor' ||
                activeRole === 'patient' ||
                activeRole === 'hospital' ||
                activeRole === 'admin') && (
                <Link
                  to={`/portal/${activeRole}?section=notifications`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E9F2] bg-white px-3 py-1.5 text-xs font-semibold text-[#172B4D] transition hover:bg-[#F7F8FC]"
                >
                  <Bell className="h-3.5 w-3.5 text-[#C6283D]" />
                  <span>Alerts</span>
                </Link>
              )}
              {(activeRole === 'patient' || activeRole === 'hospital') && (
                <Link
                  to={`/portal/${activeRole}?section=create`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#C6283D] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#A81F32]"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>{activeRole === 'hospital' ? 'Emergency Request' : 'Request Blood'}</span>
                </Link>
              )}

              {isDemoAccount ? (
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#E6E9F2] bg-[#F7F8FC] p-1">
                  {PORTAL_NAV.map((item) => (
                    <button
                      key={item.role}
                      type="button"
                      onClick={() => void handleRoleSwitch(item.role)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                        activeRole === item.role
                          ? 'bg-white text-[#C6283D] shadow-xs'
                          : 'text-[#667085] hover:text-[#172B4D]'
                      }`}
                    >
                      {ROLE_LABELS[item.role]}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#21966B]">
                    Verified {ROLE_LABELS[activeRole]}
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E9F2] bg-white px-3 py-1.5 text-xs font-semibold text-[#667085] hover:text-[#C6283D]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

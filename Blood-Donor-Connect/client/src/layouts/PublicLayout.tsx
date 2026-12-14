import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Mail,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { BrandLogoMark } from '@/components/illustrations/HealthcareIllustrations';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { ROLE_LABELS } from '@/types/domain';

interface NavLinkItem {
  label: string;
  to: string;
  match: (pathname: string, search: string, hash: string) => boolean;
}

const NAV_ITEMS: NavLinkItem[] = [
  {
    label: 'Home',
    to: '/',
    match: (p, _s, h) => p === '/' && !h,
  },
  {
    label: 'Find Donors',
    to: '/directory?tab=donors',
    match: (p, s) => p === '/directory' && (!s.includes('tab=blood_banks') && !s.includes('tab=hospitals')),
  },
  {
    label: 'Blood Banks',
    to: '/directory?tab=blood_banks',
    match: (p, s) => p === '/directory' && s.includes('tab=blood_banks'),
  },
  {
    label: 'How It Works',
    to: '/#how-it-works',
    match: (p, _s, h) => p === '/' && h === '#how-it-works',
  },
  {
    label: 'About Us',
    to: '/#about-us',
    match: (p, _s, h) => p === '/' && h === '#about-us',
  },
];

export function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FC]">
      <header className="sticky top-0 z-40 border-b border-[#E6E9F2] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex shrink-0 items-center gap-3">
            <BrandLogoMark className="h-9 w-9 shrink-0" />
            <div className="whitespace-nowrap">
              <span className="block font-heading text-base font-extrabold tracking-tight text-[#172B4D]">
                BLOOD DONOR CONNECT
              </span>
              <span className="block text-[11px] font-medium text-[#667085]">
                Every Drop Connects a Life.
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const active = item.match(location.pathname, location.search, location.hash);
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                    active
                      ? 'bg-[#FFF1F3] text-[#C6283D]'
                      : 'text-[#667085] hover:bg-[#F7F8FC] hover:text-[#172B4D]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
            {user ? (
              <>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#F7F8FC] px-3 py-1.5 text-xs font-semibold text-[#172B4D]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#21966B]" />
                  {ROLE_LABELS[user.role]}
                </span>
                <Button
                  size="sm"
                  className="whitespace-nowrap"
                  onClick={() => navigate(`/portal/${user.role}`)}
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Open Portal
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="whitespace-nowrap"
                  onClick={logout}
                >
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  className="whitespace-nowrap"
                  onClick={() => navigate('/login')}
                >
                  Login
                </Button>
                <Button
                  size="sm"
                  className="whitespace-nowrap"
                  onClick={() => navigate('/register?role=donor')}
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Become a Donor
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-xl p-2 text-[#172B4D] hover:bg-[#F7F8FC] lg:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-[#E6E9F2] bg-white px-4 py-4 lg:hidden">
            <div className="flex flex-col gap-1.5">
              {NAV_ITEMS.map((item) => {
                const active = item.match(location.pathname, location.search, location.hash);
                return (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                      active
                        ? 'bg-[#FFF1F3] text-[#C6283D]'
                        : 'text-[#667085] hover:bg-[#F7F8FC]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <div className="mt-3 flex gap-2 border-t border-[#F2F4F7] pt-3">
                {user ? (
                  <>
                    <Button
                      className="flex-1"
                      onClick={() => {
                        setMobileOpen(false);
                        navigate(`/portal/${user.role}`);
                      }}
                    >
                      Open Portal
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        logout();
                        setMobileOpen(false);
                      }}
                    >
                      Sign Out
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        setMobileOpen(false);
                        navigate('/login');
                      }}
                    >
                      Login
                    </Button>
                    <Button
                      className="flex-1"
                      onClick={() => {
                        setMobileOpen(false);
                        navigate('/register?role=donor');
                      }}
                    >
                      Become a Donor
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[#E6E9F2] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
            {/* Brand Column */}
            <div className="lg:col-span-4">
              <Link to="/" className="flex items-center gap-3">
                <BrandLogoMark className="h-9 w-9" />
                <div>
                  <p className="font-heading text-sm font-extrabold tracking-tight text-[#172B4D]">
                    BLOOD DONOR CONNECT
                  </p>
                  <p className="text-xs font-medium text-[#667085]">
                    Every Drop Connects a Life.
                  </p>
                </div>
              </Link>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#667085]">
                Clinical-grade blood donation coordination connecting verified donors,
                patients, trauma hospitals, and cold-chain blood banks.
              </p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#21966B]">
                <ShieldCheck className="h-3.5 w-3.5" />
                24/7 Emergency Coordination Ready
              </div>
            </div>

            {/* Navigation Column */}
            <div className="lg:col-span-3">
              <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-[#172B4D]">
                Navigation
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm text-[#667085]">
                <li>
                  <Link to="/" className="transition hover:text-[#C6283D]">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/directory?tab=donors" className="transition hover:text-[#C6283D]">
                    Find Donors
                  </Link>
                </li>
                <li>
                  <Link to="/directory?tab=blood_banks" className="transition hover:text-[#C6283D]">
                    Blood Banks
                  </Link>
                </li>
                <li>
                  <Link to="/requests" className="transition hover:text-[#C6283D]">
                    Emergency Requests
                  </Link>
                </li>
                <li>
                  <Link to="/#how-it-works" className="transition hover:text-[#C6283D]">
                    How It Works
                  </Link>
                </li>
                <li>
                  <Link to="/portal" className="transition hover:text-[#C6283D]">
                    Stakeholder Portals
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact Column */}
            <div className="lg:col-span-3">
              <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-[#172B4D]">
                Contact &amp; Dispatch
              </h4>
              <ul className="mt-4 space-y-3 text-sm text-[#667085]">
                <li>
                  <a
                    href="mailto:care@blooddonorconnect.org"
                    className="inline-flex items-center gap-2 break-all transition hover:text-[#C6283D]"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-[#C6283D]" />
                    care@blooddonorconnect.org
                  </a>
                </li>
                <li>
                  <a
                    href="tel:+18005553767"
                    className="inline-flex items-center gap-2 transition hover:text-[#C6283D]"
                  >
                    <Phone className="h-4 w-4 shrink-0 text-[#C6283D]" />
                    +1 (800) 555-3767
                  </a>
                </li>
                <li className="inline-flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#667085]" />
                  <span>150 Medical Square, Suite 400, Boston, MA 02115</span>
                </li>
              </ul>
            </div>

            {/* Legal Column */}
            <div className="lg:col-span-2">
              <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-[#172B4D]">
                Legal
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm text-[#667085]">
                <li>
                  <Link to="/legal/privacy" className="transition hover:text-[#C6283D]">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/legal/terms" className="transition hover:text-[#C6283D]">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link to="/legal/compliance" className="transition hover:text-[#C6283D]">
                    Clinical Compliance
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#F2F4F7] pt-7 text-xs text-[#667085] sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} Blood Donor Connect. All rights reserved.</p>
            <p>Connecting Donors, Patients, Hospitals &amp; Blood Banks safely.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

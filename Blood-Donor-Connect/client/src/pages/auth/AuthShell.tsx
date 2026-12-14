import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { LockKeyhole, ShieldCheck } from 'lucide-react';
import { BrandLogoMark } from '@/components/illustrations/HealthcareIllustrations';
import { Card } from '@/components/ui/Card';

interface AuthShellProps {
  title: string;
  subtitle: string;
  asideExtra?: ReactNode;
  children: ReactNode;
}

export function AuthShell({ title, subtitle, asideExtra, children }: AuthShellProps) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-6xl items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid w-full items-start gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-center lg:col-span-5 lg:pt-4">
          <Link to="/" className="mb-6 inline-flex items-center gap-3">
            <BrandLogoMark className="h-10 w-10" />
            <div>
              <span className="block font-heading text-lg font-extrabold text-[#172B4D]">
                BLOOD DONOR CONNECT
              </span>
              <span className="block text-xs text-[#667085]">Every Drop Connects a Life.</span>
            </div>
          </Link>

          <h1 className="font-heading text-3xl font-extrabold leading-tight text-[#172B4D]">
            {title}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#667085]">{subtitle}</p>

          <div className="mt-6 space-y-2.5 text-xs text-[#667085]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#21966B]" />
              <span>Role-scoped portals with OTP verification &amp; JWT protection</span>
            </div>
            <div className="flex items-center gap-2">
              <LockKeyhole className="h-4 w-4 shrink-0 text-[#C6283D]" />
              <span>Bcrypt password hashing &amp; restricted Administrator provisioning</span>
            </div>
          </div>

          {asideExtra && <div className="mt-7">{asideExtra}</div>}
        </div>

        <div className="lg:col-span-7">
          <Card padding="lg" className="shadow-card">
            {children}
          </Card>
        </div>
      </div>
    </div>
  );
}

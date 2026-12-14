import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

const LEGAL_CONTENT: Record<
  string,
  { title: string; updated: string; badge: string; sections: Array<{ heading: string; body: string }> }
> = {
  privacy: {
    title: 'Privacy Policy & Donor Data Protection',
    updated: 'December 2026',
    badge: 'Data Stewardship',
    sections: [
      {
        heading: '1. Clinical & Personal Data Minimization',
        body: 'Blood Donor Connect collects only the information required to coordinate safe, compatible blood donations—such as verified contact details, city/neighborhood, ABO/Rh blood group, and donation eligibility intervals.',
      },
      {
        heading: '2. Visibility Controls',
        body: 'Donors control their real-time availability status (Available, Cooldown, Unavailable). Personal contact details are shared strictly with accredited hospital or blood bank coordinators during matched fulfillment.',
      },
      {
        heading: '3. Security & Auditability',
        body: 'All authentication sessions use signed JWT credentials and every stock dispatch or status transition is recorded in an immutable audit trail.',
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    updated: 'December 2026',
    badge: 'Platform Governance',
    sections: [
      {
        heading: '1. Intended Clinical Coordination Use',
        body: 'Blood Donor Connect facilitates communication, inventory visibility, and donor-request matching between voluntary donors, patients, accredited hospitals, and licensed blood banks.',
      },
      {
        heading: '2. Medical Screening Authority',
        body: 'Final medical eligibility screening, infectious disease testing, and cross-matching remain the sole responsibility of licensed blood banks and treating clinical staff.',
      },
      {
        heading: '3. Responsible Usage',
        body: 'Users agree to provide accurate blood group and facility accreditation information and to use emergency priority flags solely for verified clinical need.',
      },
    ],
  },
  compliance: {
    title: 'Clinical Safety & Compliance Standards',
    updated: 'December 2026',
    badge: 'Cold-Chain & Cross-Match',
    sections: [
      {
        heading: '1. ABO/Rh Compatibility Safeguards',
        body: 'Our matching engine enforces red blood cell compatibility rules across all eight ABO/Rh phenotypes before surfacing candidate donors or inventory units.',
      },
      {
        heading: '2. Cold-Chain Telemetry (2°C – 6°C)',
        body: 'Partner blood banks report storage temperature status alongside available and reserved component counts to maintain transfusion readiness.',
      },
      {
        heading: '3. Donor Recovery Intervals',
        body: 'Eligibility tracking enforces standard 90-day whole-blood recovery windows to protect donor health.',
      },
    ],
  },
};

export function LegalPage() {
  const { doc = 'privacy' } = useParams<{ doc: string }>();
  const content = LEGAL_CONTENT[doc] ?? LEGAL_CONTENT.privacy;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#667085] hover:text-[#172B4D]">
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </Link>

      <Card padding="lg" className="mt-6">
        <Badge tone="success" className="mb-3">
          <ShieldCheck className="h-3.5 w-3.5" />
          {content.badge}
        </Badge>
        <h1 className="font-heading text-3xl font-extrabold text-[#172B4D]">
          {content.title}
        </h1>
        <p className="mt-1 text-xs font-medium text-[#667085]">
          Last updated: {content.updated}
        </p>

        <div className="mt-8 space-y-6 border-t border-[#F2F4F7] pt-6">
          {content.sections.map((section) => (
            <div key={section.heading}>
              <h2 className="font-heading text-base font-bold text-[#172B4D]">
                {section.heading}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#667085]">{section.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#F2F4F7] pt-6">
          <div className="flex flex-wrap gap-2">
            <Link to="/legal/privacy">
              <Button size="sm" variant={doc === 'privacy' ? 'secondary' : 'outline'}>
                Privacy Policy
              </Button>
            </Link>
            <Link to="/legal/terms">
              <Button size="sm" variant={doc === 'terms' ? 'secondary' : 'outline'}>
                Terms of Service
              </Button>
            </Link>
            <Link to="/legal/compliance">
              <Button size="sm" variant={doc === 'compliance' ? 'secondary' : 'outline'}>
                Clinical Compliance
              </Button>
            </Link>
          </div>
          <Link to="/register?role=donor">
            <Button size="sm">Become a Donor</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}

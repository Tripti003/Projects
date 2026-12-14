import { Link } from 'react-router-dom';
import { ArrowLeft, Droplets } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-6 py-24 text-center">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF1F3] text-[#C6283D]">
        <Droplets className="h-7 w-7" />
      </div>
      <h1 className="font-heading text-3xl font-extrabold text-[#172B4D]">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-[#667085]">
        The route you requested does not exist in Blood Donor Connect. Return to the live network overview or open a stakeholder portal.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/">
          <Button leftIcon={<ArrowLeft className="h-4 w-4" />}>Back to Home</Button>
        </Link>
        <Link to="/portal">
          <Button variant="outline">Open Portals</Button>
        </Link>
      </div>
    </div>
  );
}

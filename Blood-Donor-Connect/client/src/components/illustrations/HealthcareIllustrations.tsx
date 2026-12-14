export function BrandLogoMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="12" fill="#C6283D" />
      <path
        d="M20 8.5C20 8.5 12.2 17.6 12.2 23.1C12.2 27.46 15.69 31 20 31C24.31 31 27.8 27.46 27.8 23.1C27.8 17.6 20 8.5 20 8.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M15.2 23.4H17.6L19.1 20.5L21 25.8L22.5 23.4H24.8"
        stroke="#C6283D"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HeroNetworkIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-[560px]">
      {/* Ambient Soft Clinical Glow */}
      <div className="absolute -inset-6 rounded-[36px] bg-gradient-to-tr from-[#C6283D]/10 via-[#E63950]/5 to-[#21966B]/10 blur-3xl" />

      <div className="relative rounded-[28px] border border-[#E6E9F2] bg-white p-5 shadow-[0_24px_64px_rgba(23,43,77,0.08)] sm:p-6">
        {/* Top Clinical Status Header */}
        <div className="mb-4 flex items-center justify-between border-b border-[#F2F4F7] pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#21966B]" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#21966B]" />
            </span>
            <span className="font-heading text-xs font-bold uppercase tracking-wider text-[#172B4D]">
              Donor-to-Hospital Care Bridge
            </span>
          </div>
          <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#21966B]">
            ABO Cross-Match Verified
          </span>
        </div>

        {/* Custom Editorial Healthcare Vector Illustration */}
        <svg
          viewBox="0 0 520 280"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full"
          role="img"
          aria-label="Illustration of blood donor, verified blood bank cold chain, and hospital care coordination"
        >
          <defs>
            <linearGradient id="heroCanvas" x1="0" y1="0" x2="520" y2="280" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F7F8FC" />
              <stop offset="100%" stopColor="#FFFFFF" />
            </linearGradient>
            <linearGradient id="dropGrad" x1="260" y1="78" x2="260" y2="176" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E63950" />
              <stop offset="100%" stopColor="#C6283D" />
            </linearGradient>
          </defs>

          <rect width="520" height="280" rx="18" fill="url(#heroCanvas)" stroke="#EEF1F6" />

          {/* Subtle Medical Orbit Rings */}
          <circle cx="260" cy="134" r="96" stroke="#E6E9F2" strokeDasharray="5 5" />
          <circle cx="260" cy="134" r="64" stroke="#FECDD3" strokeOpacity="0.8" />

          {/* Connecting Lifeline Paths */}
          <path
            d="M170 78C198 78 206 128 234 128"
            stroke="#C6283D"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M170 198C198 198 206 142 234 142"
            stroke="#21966B"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M286 128C314 128 322 78 350 78"
            stroke="#172B4D"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M286 142C314 142 322 198 350 198"
            stroke="#E63950"
            strokeWidth="2.4"
            strokeDasharray="5 5"
            strokeLinecap="round"
          />

          {/* Central Heart-Drop Emblem */}
          <circle cx="260" cy="134" r="42" fill="#FFF1F3" />
          <path
            d="M260 94C260 94 231 124.5 231 143.5C231 159.5 244 172.5 260 172.5C276 172.5 289 159.5 289 143.5C289 124.5 260 94 260 94Z"
            fill="url(#dropGrad)"
          />
          {/* ECG Lifebeat Inside Blood Drop */}
          <path
            d="M242 145H250L255 133L262 155L267 141L270 145H278"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Left Top Card: Voluntary Donor */}
          <rect x="16" y="46" width="156" height="64" rx="14" fill="#FFFFFF" stroke="#E6E9F2" />
          <circle cx="40" cy="78" r="13" fill="#FFF1F3" />
          <circle cx="40" cy="73" r="4" fill="#C6283D" />
          <path d="M33 84.5C34 80.5 36.8 79 40 79C43.2 79 46 80.5 47 84.5" stroke="#C6283D" strokeWidth="1.9" strokeLinecap="round" />
          <text x="61" y="73" fill="#172B4D" fontSize="11" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Verified Donor
          </text>
          <text x="61" y="89" fill="#667085" fontSize="9.5" fontFamily="Inter, sans-serif">
            O- · Eligible Now
          </text>

          {/* Left Bottom Card: Cold-Chain Blood Bank */}
          <rect x="16" y="166" width="156" height="64" rx="14" fill="#FFFFFF" stroke="#E6E9F2" />
          <circle cx="40" cy="198" r="13" fill="#ECFDF5" />
          <path d="M40 190V206M32 198H48" stroke="#21966B" strokeWidth="2.3" strokeLinecap="round" />
          <text x="61" y="193" fill="#172B4D" fontSize="11" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Blood Bank
          </text>
          <text x="61" y="209" fill="#21966B" fontSize="9.5" fontWeight="600" fontFamily="Inter, sans-serif">
            3.8°C Cold Chain
          </text>

          {/* Right Top Card: Partner Hospital */}
          <rect x="348" y="46" width="156" height="64" rx="14" fill="#FFFFFF" stroke="#E6E9F2" />
          <circle cx="372" cy="78" r="13" fill="#172B4D" fillOpacity="0.08" />
          <rect x="365" y="71" width="14" height="14" rx="3" stroke="#172B4D" strokeWidth="1.8" />
          <path d="M372 74V82M368 78H376" stroke="#172B4D" strokeWidth="1.8" strokeLinecap="round" />
          <text x="393" y="73" fill="#172B4D" fontSize="11" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Trauma Care
          </text>
          <text x="393" y="89" fill="#667085" fontSize="9.5" fontFamily="Inter, sans-serif">
            Surgical Ready
          </text>

          {/* Right Bottom Card: Patient Match */}
          <rect x="348" y="166" width="156" height="64" rx="14" fill="#FFFFFF" stroke="#E6E9F2" />
          <circle cx="372" cy="198" r="13" fill="#FFF1F3" />
          <path
            d="M372 204.5C372 204.5 365.5 200.2 365.5 195.8C365.5 193.7 367.1 192.2 369 192.2C370.3 192.2 371.4 192.9 372 194C372.6 192.9 373.7 192.2 375 192.2C376.9 192.2 378.5 193.7 378.5 195.8C378.5 200.2 372 204.5 372 204.5Z"
            fill="#E63950"
          />
          <text x="393" y="193" fill="#172B4D" fontSize="11" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Patient Care
          </text>
          <text x="393" y="209" fill="#C6283D" fontSize="9.5" fontWeight="600" fontFamily="Inter, sans-serif">
            Unit Matched
          </text>

          {/* Bottom Caption Pill inside Canvas */}
          <rect x="165" y="242" width="190" height="24" rx="12" fill="#FFFFFF" stroke="#E6E9F2" />
          <circle cx="182" cy="254" r="4" fill="#21966B" />
          <text x="194" y="257.5" fill="#172B4D" fontSize="10" fontWeight="600" fontFamily="Inter, sans-serif">
            Every Drop Connects a Life
          </text>
        </svg>

        {/* Clean Bottom Metrics Row */}
        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-[#F7F8FC] px-3 py-2.5">
            <p className="text-[11px] font-medium text-[#667085]">Compatibility</p>
            <p className="mt-0.5 font-heading text-sm font-extrabold text-[#172B4D]">
              8 ABO / Rh Types
            </p>
          </div>
          <div className="rounded-xl bg-[#F7F8FC] px-3 py-2.5">
            <p className="text-[11px] font-medium text-[#667085]">Eligibility Guard</p>
            <p className="mt-0.5 font-heading text-sm font-extrabold text-[#21966B]">
              90-Day Cooldown
            </p>
          </div>
          <div className="rounded-xl bg-[#F7F8FC] px-3 py-2.5">
            <p className="text-[11px] font-medium text-[#667085]">Emergency Link</p>
            <p className="mt-0.5 font-heading text-sm font-extrabold text-[#C6283D]">
              24/7 Live Sync
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

import React from 'react';

// Add the original artwork here to replace the text fallback automatically.
const logos = import.meta.glob<string>('../../assets/fixly-logo.{png,jpg,jpeg,webp,svg}', {
  eager: true,
  query: '?url',
  import: 'default',
});
const logoUrl = Object.values(logos)[0];

export const FixlyBrand: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`inline-flex items-center rounded-xl bg-[#f7f7f7] px-3 py-1.5 ${className}`}>
    {logoUrl ? (
      <img src={logoUrl} alt="Fixly" className="h-10 w-auto max-w-full object-contain sm:h-12" />
    ) : (
      <span className="text-3xl font-bold tracking-tight leading-none text-[#251916]" aria-label="Fixly">
        Fix<span className="text-[#a7250d]">ly</span>
      </span>
    )}
  </span>
);

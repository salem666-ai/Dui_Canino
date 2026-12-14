import React from 'react';
import { Heart, PawPrint, Sparkles } from 'lucide-react';
import { CondolenceCardPayload } from '../types/pet';
import { formatDateEs } from '../utils/petLogic';
import { PetAvatar } from './PetAvatar';

interface CondolenceCardPreviewProps {
  card: CondolenceCardPayload;
  photoSrc?: string;
}

export const CondolenceCardPreview = React.forwardRef<
  HTMLDivElement,
  CondolenceCardPreviewProps
>(({ card, photoSrc }, ref) => {
  const resolvedPhoto = photoSrc || card.photoUrl || '';

  return (
    <div
      ref={ref}
      className="relative overflow-hidden rounded-3xl border border-amber-200/80 bg-gradient-to-b from-[#FCFBF7] via-white to-[#F7F4EC] p-6 sm:p-8 shadow-md shadow-slate-900/5 text-center"
    >
      {/* Subtle decorative top hairline */}
      <div className="mx-auto mb-5 flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#1E3A8A]/80">
        <Sparkles className="h-3.5 w-3.5 text-amber-600" />
        <span>En Memoria · Huella Eterna</span>
        <Sparkles className="h-3.5 w-3.5 text-amber-600" />
      </div>

      {/* Pet Portrait */}
      <div className="relative mx-auto w-32 h-32 sm:w-36 sm:h-36">
        <div className="absolute -inset-1.5 rounded-full bg-gradient-to-tr from-amber-200/80 via-slate-200/70 to-[#1E3A8A]/25" />
        <div className="relative h-full w-full overflow-hidden rounded-full border-4 border-white bg-slate-100 shadow-sm">
          <PetAvatar
            src={resolvedPhoto}
            name={card.petName}
            species={card.species}
            className="h-full w-full rounded-full object-cover"
          />
        </div>
        <div className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-[#1E3A8A] text-amber-200 border-2 border-white shadow-sm">
          <Heart className="h-4 w-4 fill-current" />
        </div>
      </div>

      {/* Name & Life Dates */}
      <div className="mt-5 space-y-1">
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          {card.petName}
        </h2>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {card.species} · {card.breed}
        </p>
        <p className="pt-1 font-mono text-xs font-semibold text-amber-800 tabular-nums">
          {card.birthDate ? formatDateEs(card.birthDate) : 'Recuerdo'}
          <span className="mx-2 text-amber-400">✦</span>
          {card.deceasedAt ? formatDateEs(card.deceasedAt) : 'Siempre en el corazón'}
        </p>
      </div>

      {/* Divider */}
      <div className="mx-auto my-5 flex max-w-[200px] items-center gap-3">
        <div className="h-px flex-1 bg-amber-200/90" />
        <PawPrint className="h-3.5 w-3.5 text-amber-600/80" />
        <div className="h-px flex-1 bg-amber-200/90" />
      </div>

      {/* Addressed to Owner + Tribute Message */}
      <div className="mx-auto max-w-md space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-[#1E3A8A]">
          Para {card.ownerName} y familia
        </p>
        <p className="text-sm sm:text-[15px] leading-relaxed text-slate-700 whitespace-pre-line">
          &ldquo;{card.message}&rdquo;
        </p>
      </div>

      {/* Signature Footer */}
      <div className="mt-6 pt-4 border-t border-amber-200/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
        <span className="font-semibold text-slate-700">
          {card.senderName || 'Familia HuellaCare El Salvador'}
        </span>
        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
          DUI {card.duiNumber}
        </span>
      </div>
    </div>
  );
});

CondolenceCardPreview.displayName = 'CondolenceCardPreview';

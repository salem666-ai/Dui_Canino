import React, { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  MapPin,
  MessageCircle,
  PawPrint,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { PetProfile } from '../types/pet';
import {
  buildTelUrl,
  buildWhatsAppEmergencyUrl,
  calculateAgeLabel,
  evaluateDuiValidity,
  formatSalvadorPhone,
} from '../utils/petLogic';
import { decodePetFromQrParam } from '../utils/qrCodec';
import { DEFAULT_MAX_DUI, DEFAULT_MAX_PHOTO } from '../utils/storage';
import { PetAvatar } from './PetAvatar';

interface PublicProfileViewProps {
  localPets: PetProfile[];
}

export const PublicProfileView: React.FC<PublicProfileViewProps> = ({ localPets }) => {
  const [searchParams] = useSearchParams();
  const encoded = searchParams.get('d');
  const pet = decodePetFromQrParam(encoded);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [encoded]);

  if (!pet) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-7 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-extrabold text-slate-900">
            Enlace QR inválido o incompleto
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            No pudimos leer los datos de esta placa HuellaCare. Verifica que escaneaste el código QR completo.
          </p>
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#172554] transition"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Ir a HuellaCare</span>
          </Link>
        </div>
      </div>
    );
  }

  // Match local photo if previewed on owner's device, or Max's bundled photo if demo ID
  const matchedLocal = localPets.find((p) => p.duiNumber === pet.duiNumber);
  const resolvedPhoto =
    matchedLocal?.photoDataUrl ?? (pet.duiNumber === DEFAULT_MAX_DUI ? DEFAULT_MAX_PHOTO : undefined);

  const waUrl = buildWhatsAppEmergencyUrl(pet.name, pet.duiNumber, pet.ownerWhatsapp, pet.isLost);
  const telUrl = buildTelUrl(pet.ownerWhatsapp);
  const ageLabel = calculateAgeLabel(pet.birthDate);
  const validity = evaluateDuiValidity(pet.expiresAt);

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-12">
      {/* Animated Emergency Banner when Lost Alert is Active */}
      {pet.isLost && (
        <div
          role="alert"
          className="bg-[#EF4444] text-white px-4 py-4 shadow-md"
        >
          <div className="mx-auto max-w-2xl flex flex-col sm:flex-row items-center justify-center gap-2.5 text-center sm:text-left">
            <AlertTriangle className="h-6 w-6 shrink-0 animate-bounce" />
            <div>
              <p className="font-display text-sm sm:text-base font-extrabold tracking-wide">
                ¡ESTOY PERDIDO! POR FAVOR AYÚDAME A VOLVER A CASA
              </p>
              {pet.lostMessage && (
                <p className="mt-0.5 text-xs sm:text-sm text-red-50">{pet.lostMessage}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Top Official Header */}
      <header className="bg-[#1E3A8A] text-white">
        <div className="mx-auto max-w-2xl px-4 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <PawPrint className="h-5 w-5 text-emerald-300 shrink-0" />
            <span className="font-display text-base font-extrabold tracking-tight whitespace-nowrap">
              HuellaCare
            </span>
          </div>
          <Link
            to="/"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20 transition whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Mi app</span>
          </Link>
        </div>
      </header>

      {/* Main Public Emergency Card */}
      <main className="mx-auto max-w-2xl px-4 pt-6 space-y-5">
        <section className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-5 sm:p-7">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
              <PetAvatar
                src={resolvedPhoto}
                name={pet.name}
                species={pet.species}
                className="h-28 w-28 sm:h-32 sm:w-32 rounded-2xl border-2 border-[#1E3A8A]/15 shrink-0"
                iconSize={36}
              />

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <span className="font-mono text-xs font-semibold text-[#1E3A8A] tabular-nums">
                    {pet.duiNumber}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold ${
                      pet.isLost ? 'text-[#B91C1C]' : 'text-[#047857]'
                    }`}
                  >
                    {pet.isLost ? (
                      <AlertTriangle className="h-3.5 w-3.5" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    <span>{pet.isLost ? 'Extraviado' : 'En casa'}</span>
                  </span>
                </div>

                <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-slate-900">
                  {pet.name}
                </h1>

                <p className="mt-1 text-sm text-slate-600">
                  {pet.species} · {pet.breed} · {pet.sex} · {ageLabel}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  <span>{pet.duiFormat === 'impreso' ? 'DUI Impreso' : 'DUI Digital'}</span>
                  <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                  <span
                    className={`font-semibold ${
                      validity.status === 'vencido'
                        ? 'text-[#B91C1C]'
                        : validity.status === 'por_vencer'
                        ? 'text-[#B45309]'
                        : 'text-[#047857]'
                    }`}
                  >
                    {validity.label}
                  </span>
                </p>

                <div className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-700">
                  <MapPin className="h-4 w-4 text-[#1E3A8A] shrink-0" />
                  <span>
                    {pet.municipality}, {pet.department}, El Salvador
                  </span>
                </div>
              </div>
            </div>

            {/* Primary Giant Emergency Contact CTAs */}
            <div className="mt-6 space-y-3">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[54px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#10B981] px-4 py-3 text-[15px] sm:text-base font-extrabold text-white shadow-md shadow-emerald-600/20 hover:bg-[#059669] active:scale-[0.99] transition whitespace-nowrap"
              >
                <MessageCircle className="h-5 w-5 shrink-0" />
                <span>Contactar al dueño por WhatsApp</span>
              </a>

              {pet.isLost && (
                <a
                  href={telUrl}
                  className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#EF4444] px-4 py-3 text-[15px] sm:text-base font-bold text-white shadow-md shadow-red-600/20 hover:bg-[#DC2626] active:scale-[0.99] transition whitespace-nowrap tabular-nums"
                >
                  <PhoneCall className="h-5 w-5 shrink-0" />
                  <span>Llamar ({formatSalvadorPhone(pet.ownerWhatsapp)})</span>
                </a>
              )}
            </div>

            {/* Owner Details */}
            <div className="mt-5 rounded-2xl bg-slate-50 border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
              <div>
                <p className="text-xs text-slate-500">Dueño / Responsable</p>
                <p className="font-semibold text-slate-900">{pet.ownerName}</p>
              </div>
              <div className="sm:text-right">
                <p className="text-xs text-slate-500">Teléfono El Salvador</p>
                <a
                  href={telUrl}
                  className="font-mono font-semibold text-[#1E3A8A] hover:underline tabular-nums"
                >
                  {formatSalvadorPhone(pet.ownerWhatsapp)}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Critical Allergies & Physical Traits */}
        <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4">
            <div className="flex items-center gap-2 text-amber-900">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <h2 className="font-display text-sm font-bold">
                Alergias y condiciones médicas críticas
              </h2>
            </div>
            <p className="mt-1.5 text-sm text-amber-950 leading-relaxed">
              {pet.allergies.trim() || 'Ninguna alergia registrada.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Color y señas particulares</p>
              <p className="mt-0.5 font-medium text-slate-800">
                {pet.colorMarkings.trim() || 'No especificado'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Esterilizado</p>
              <p className="mt-0.5 font-medium text-slate-800">
                {pet.sterilized ? 'Sí, esterilizado' : 'No'}
              </p>
            </div>
            {pet.medicalNotes.trim() && (
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500">Notas de cuidado y comportamiento</p>
                <p className="mt-0.5 text-slate-700 leading-relaxed">{pet.medicalNotes}</p>
              </div>
            )}
          </div>
        </section>

        <footer className="text-center text-xs text-slate-500 flex flex-col items-center gap-1 pt-2">
          <div className="inline-flex items-center gap-1.5 font-semibold text-[#1E3A8A]">
            <ShieldCheck className="h-4 w-4 text-[#10B981]" />
            <span>DUI Digital verificado por HuellaCare El Salvador</span>
          </div>
          <Link to="/" className="text-[#1E3A8A] underline underline-offset-2 hover:text-[#172554]">
            Crea gratis el DUI Digital para tu mascota
          </Link>
        </footer>
      </main>
    </div>
  );
};

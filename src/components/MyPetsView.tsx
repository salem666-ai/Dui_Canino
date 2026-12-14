import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Crown,
  MessageCircle,
  Pencil,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react';
import { PetProfile } from '../types/pet';
import { buildMultiHuellaWhatsAppUrl, calculateAgeLabel } from '../utils/petLogic';
import { PetAvatar } from './PetAvatar';

interface MyPetsViewProps {
  pets: PetProfile[];
  activePetId: string;
  onSelectPet: (id: string) => void;
  onEditActivePet: () => void;
}

export const MyPetsView: React.FC<MyPetsViewProps> = ({
  pets,
  activePetId,
  onSelectPet,
  onEditActivePet,
}) => {
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [billingCycle, setBillingCycle] = useState<'mensual' | 'anual'>('anual');

  const activePet = pets.find((p) => p.id === activePetId) ?? pets[0];
  const whatsappPlanUrl = buildMultiHuellaWhatsAppUrl(billingCycle, activePet?.name);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Mis Mascotas
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            <span>Plan Gratuito activo</span>
            <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
            <span className="tabular-nums">{pets.length} de 1 mascota registrada</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowUpgradeModal(true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#172554] active:scale-[0.98] transition whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Agregar otra mascota</span>
        </button>
      </div>

      {/* Pet Selector Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {pets.map((pet) => {
          const isSelected = pet.id === activePetId;
          return (
            <div
              key={pet.id}
              className={`rounded-2xl bg-white border p-5 transition ${
                isSelected ? 'border-[#1E3A8A] ring-2 ring-[#1E3A8A]/10' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start gap-4">
                <PetAvatar
                  src={pet.photoDataUrl}
                  name={pet.name}
                  species={pet.species}
                  className="h-20 w-20 rounded-2xl border border-slate-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-extrabold text-slate-900 truncate">
                      {pet.name}
                    </h2>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A8A] shrink-0">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Activa</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5 truncate">
                    {pet.species} · {pet.breed} · {calculateAgeLabel(pet.birthDate)}
                  </p>
                  <p className="font-mono text-xs font-semibold text-[#1E3A8A] mt-1.5 tabular-nums">
                    {pet.duiNumber}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 truncate">
                    {pet.municipality}, {pet.department}
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center gap-2.5">
                {!isSelected && (
                  <button
                    type="button"
                    onClick={() => onSelectPet(pet.id)}
                    className="flex-1 min-h-[44px] rounded-xl bg-[#EFF6FF] px-4 text-xs font-semibold text-[#1E3A8A] hover:bg-[#DBEAFE] transition"
                  >
                    Seleccionar perfil
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onSelectPet(pet.id);
                    onEditActivePet();
                  }}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>{pet.isDemo ? 'Reemplazar con mi mascota' : 'Editar perfil'}</span>
                </button>
              </div>
            </div>
          );
        })}

        {/* Multi-Huella Teaser Card */}
        <button
          type="button"
          onClick={() => setShowUpgradeModal(true)}
          className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-6 text-left hover:border-[#1E3A8A] hover:bg-[#EFF6FF]/40 transition flex flex-col justify-between min-h-[180px]"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1E3A8A]/10 text-[#1E3A8A]">
              <Crown className="h-5 w-5" />
            </div>
            <span className="font-mono text-xs font-semibold text-[#1E3A8A] tabular-nums">
              Desde $1.99/mes
            </span>
          </div>

          <div className="mt-4">
            <h3 className="font-display text-base font-bold text-slate-900">
              ¿Tienes más de una mascota en casa?
            </h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Con el Plan Multi-Huella registras hasta 10 mascotas con DUI Digital, placas QR y cartilla de vacunas en un solo lugar.
            </p>
          </div>
        </button>
      </div>

      {/* Plan Multi-Huella Modal */}
      {showUpgradeModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="multihuella-title"
        >
          <div className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="bg-[#1E3A8A] px-6 py-5 text-white flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-emerald-300">
                  HuellaCare El Salvador
                </p>
                <h2 id="multihuella-title" className="mt-1 font-display text-xl font-extrabold">
                  Plan Multi-Huella
                </h2>
                <p className="mt-1 text-xs text-blue-100 leading-relaxed">
                  Tu cuenta gratuita incluye 1 DUI Digital completo. Activa Multi-Huella para proteger a toda tu manada.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUpgradeModal(false)}
                aria-label="Cerrar ventana del Plan Multi-Huella"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Billing Toggle */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  aria-label="Seleccionar Plan Mensual $1.99 por mes"
                  aria-pressed={billingCycle === 'mensual'}
                  onClick={() => setBillingCycle('mensual')}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    billingCycle === 'mensual'
                      ? 'border-[#1E3A8A] bg-[#EFF6FF]'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <p className="text-xs font-semibold text-slate-600">Plan Mensual</p>
                  <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                    $1.99<span className="text-xs font-sans font-normal text-slate-500">/mes</span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Sin contratos</p>
                </button>

                <button
                  type="button"
                  aria-label="Seleccionar Plan Anual $17.99 por año"
                  aria-pressed={billingCycle === 'anual'}
                  onClick={() => setBillingCycle('anual')}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    billingCycle === 'anual'
                      ? 'border-[#1E3A8A] bg-[#EFF6FF]'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-semibold text-[#1E3A8A]">Plan Anual</p>
                    <span className="text-[10px] font-bold text-[#047857]">Ahorra 25%</span>
                  </div>
                  <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                    $17.99<span className="text-xs font-sans font-normal text-slate-500">/año</span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Equivale a $1.50/mes</p>
                </button>
              </div>

              {/* Benefits */}
              <ul className="space-y-2.5 text-sm text-slate-700">
                {[
                  'Hasta 10 mascotas con DUI Digital y código QR único',
                  'Cartillas independientes de vacunas y antipulgas',
                  'Alertas de Extravío con ficha pública prioritaria',
                  'Activación manual rápida por WhatsApp en El Salvador',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="space-y-2.5 pt-1">
                <a
                  href={whatsappPlanUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#10B981] px-5 py-3 text-sm font-bold text-white hover:bg-[#059669] transition"
                >
                  <MessageCircle className="h-5 w-5" />
                  <span>
                    Solicitar activación por WhatsApp ({billingCycle === 'mensual' ? '$1.99/mes' : '$17.99/año'})
                  </span>
                </a>

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#1E3A8A]" />
                  <span>Fase de validación · Activación asistida por el equipo HuellaCare</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

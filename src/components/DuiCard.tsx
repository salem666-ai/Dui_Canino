import React, { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { toPng } from 'html-to-image';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  MapPin,
  MessageCircle,
  PawPrint,
  Pencil,
  Phone,
  Printer,
  RefreshCw,
  RotateCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createPrintOrder, syncOwnerPetToFirestore } from '../services/firestoreService';
import { DeliveryType, DuiFormat, PetProfile } from '../types/pet';
import {
  buildPrintOrderWhatsAppUrl,
  calculateAgeLabel,
  evaluateDuiValidity,
  formatDateEs,
  formatSalvadorPhone,
} from '../utils/petLogic';
import { buildPublicProfileUrl } from '../utils/qrCodec';
import { PetAvatar } from './PetAvatar';

interface DuiCardProps {
  pet: PetProfile;
  onToggleLost: (nextLost: boolean) => void;
  onChangeFormat: (nextFormat: DuiFormat) => void;
  onRenewAnnual: () => void;
  onEditPet: () => void;
  onOpenPublicPreview: () => void;
}

interface CardFaceProps {
  pet: PetProfile;
  publicUrl: string;
}

export const DuiFrontFace: React.FC<CardFaceProps> = ({ pet }) => {
  const ageLabel = calculateAgeLabel(pet.birthDate);
  const validity = evaluateDuiValidity(pet.expiresAt);

  return (
    <div className="h-full w-full flex flex-col overflow-hidden rounded-2xl bg-white border border-slate-200/90 shadow-lg shadow-slate-900/5 dui-pattern">
      {/* Official Header Band */}
      <div className="bg-[#1E3A8A] px-4 py-3 text-white">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 border border-white/20">
              <PawPrint className="h-4 w-4 text-emerald-300" />
            </div>
            <div className="min-w-0 leading-tight">
              <p className="text-[10px] font-semibold tracking-[0.08em] text-blue-100 truncate">
                REPÚBLICA DE EL SALVADOR
              </p>
              <p className="text-[11px] font-bold tracking-wide text-white truncate">
                REGISTRO ANIMAL HUELLACARE
              </p>
            </div>
          </div>
          <span className="shrink-0 font-mono text-[10px] font-semibold tabular-nums text-blue-100 bg-white/10 px-2 py-0.5 rounded">
            {pet.duiFormat === 'impreso' ? 'DUI IMPRESO' : 'DUI DIGITAL'}
          </span>
        </div>
      </div>

      {/* Salvadoran sky-blue fine hairline */}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#1E3A8A] via-[#38BDF8] to-[#10B981]" />

      {/* Body */}
      <div className="flex-1 flex flex-col justify-between p-4 sm:p-5">
        <div className="flex gap-4 items-start">
          {/* Left Portrait + Official Paw Seal */}
          <div className="flex flex-col items-center shrink-0">
            <PetAvatar
              src={pet.photoDataUrl}
              name={pet.name}
              species={pet.species}
              className="h-24 w-24 sm:h-28 sm:w-28 rounded-xl border-2 border-[#1E3A8A]/15 shadow-xs"
            />
            <div className="mt-2 flex items-center gap-1 text-[10px] font-semibold text-[#1E3A8A]/80">
              <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
              <span>Sello HuellaCare</span>
            </div>
          </div>

          {/* Right Identity Data */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500">Nombre</p>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 truncate">
                  {pet.name}
                </h2>
              </div>
              <div
                className={`shrink-0 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold ${
                  pet.isLost
                    ? 'bg-red-50 text-[#B91C1C] border border-red-200'
                    : 'bg-emerald-50 text-[#047857] border border-emerald-200'
                }`}
              >
                {pet.isLost ? (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="whitespace-nowrap">{pet.isLost ? 'Extraviado' : 'En casa'}</span>
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
              <div className="min-w-0">
                <p className="text-[10px] text-slate-500">Especie / Raza</p>
                <p className="font-semibold text-slate-800 truncate">
                  {pet.species} · {pet.breed}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-slate-500">Sexo / Esterilizado</p>
                <p className="font-semibold text-slate-800 truncate">
                  {pet.sex} · {pet.sterilized ? 'Sí' : 'No'}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-slate-500">Edad</p>
                <p className="font-semibold text-slate-800 truncate tabular-nums">{ageLabel}</p>
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-slate-500">Ubicación</p>
                <p className="font-semibold text-slate-800 truncate">
                  {pet.municipality}, {pet.department}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom ID + Annual Validity Strip */}
        <div className="mt-4 pt-3 border-t border-slate-200/80 grid grid-cols-3 gap-2 items-end">
          <div className="min-w-0">
            <p className="text-[10px] text-slate-500">Número DUI</p>
            <p className="font-mono text-xs sm:text-sm font-semibold tracking-wide text-[#1E3A8A] tabular-nums truncate">
              {pet.duiNumber}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] text-slate-500">Vigencia anual</p>
            <p
              className={`font-mono text-[11px] font-semibold tabular-nums truncate ${
                validity.status === 'vencido'
                  ? 'text-[#B91C1C]'
                  : validity.status === 'por_vencer'
                  ? 'text-[#B45309]'
                  : 'text-[#047857]'
              }`}
            >
              {formatDateEs(pet.expiresAt)}
            </p>
          </div>
          <div className="text-right min-w-0">
            <p className="text-[10px] text-slate-500">Responsable</p>
            <p className="text-xs font-semibold text-slate-800 truncate">
              {pet.ownerName}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const DuiBackFace: React.FC<CardFaceProps> = ({ pet, publicUrl }) => {
  return (
    <div className="h-full w-full flex flex-col overflow-hidden rounded-2xl bg-white border border-slate-200/90 shadow-lg shadow-slate-900/5 dui-pattern">
      {/* Reverse Header Band */}
      <div className="bg-[#172554] px-4 py-3 text-white flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold tracking-wide truncate">
          REVERSO • EMERGENCIA Y VIGENCIA ANUAL
        </span>
        <span className="font-mono text-[11px] text-blue-200 tabular-nums shrink-0">
          {pet.duiNumber}
        </span>
      </div>

      <div className="flex-1 flex flex-col justify-center p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4 items-center">
          {/* Critical Medical & Emergency Info */}
          <div className="space-y-3 min-w-0">
            <div className="rounded-xl bg-amber-50/90 border border-amber-200/90 p-3">
              <p className="text-[11px] font-bold text-amber-900">
                Alergias y condiciones críticas
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-950">
                {pet.allergies.trim() || 'Ninguna alergia registrada.'}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 text-xs">
              <div>
                <p className="text-[10px] text-slate-500">Contacto de emergencia (WhatsApp)</p>
                <p className="font-semibold text-slate-900 flex items-center gap-1.5 mt-0.5 tabular-nums">
                  <Phone className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                  <span>
                    {pet.ownerName} · {formatSalvadorPhone(pet.ownerWhatsapp)}
                  </span>
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 pt-0.5">
                <span>
                  Emisión: <strong className="font-mono tabular-nums">{formatDateEs(pet.issuedAt)}</strong>
                </span>
                <span>
                  Vence: <strong className="font-mono tabular-nums">{formatDateEs(pet.expiresAt)}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Crisp QR Column */}
          <div className="flex sm:flex-col items-center justify-between sm:justify-center gap-3 rounded-xl bg-white border border-slate-200 p-3 shrink-0">
            <div className="bg-white p-1.5 rounded-lg">
              <QRCodeSVG
                value={publicUrl}
                size={112}
                level="L"
                bgColor="#FFFFFF"
                fgColor="#0F172A"
              />
            </div>
            <p className="text-[11px] sm:text-[10px] leading-snug text-slate-600 sm:text-center max-w-[160px] sm:max-w-[126px] font-medium">
              Si me encuentras solo, escanea mi QR para contactar a mi familia
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const DuiCardSection: React.FC<DuiCardProps> = ({
  pet,
  onToggleLost,
  onChangeFormat,
  onRenewAnnual,
  onEditPet,
  onOpenPublicPreview,
}) => {
  const { user } = useAuth();
  const [isFlipped, setIsFlipped] = useState(false);
  const [copiedDigital, setCopiedDigital] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('retiro_veterinaria');
  const [orderStatusMsg, setOrderStatusMsg] = useState<string | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const printExportRef = useRef<HTMLDivElement>(null);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://huellacare.pages.dev';
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  const publicUrl = buildPublicProfileUrl(pet, origin, pathname);
  const validity = evaluateDuiValidity(pet.expiresAt);

  const handleCopyDigitalLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedDigital(true);
      setTimeout(() => setCopiedDigital(false), 2200);
    } catch {
      onOpenPublicPreview();
    }
  };

  const handlePrintNow = () => {
    window.print();
  };

  const handleDownloadPrintSheet = async () => {
    if (!printExportRef.current) return;
    setIsExporting(true);
    setOrderStatusMsg(null);
    try {
      const dataUrl = await toPng(printExportRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#FFFFFF',
      });
      const link = document.createElement('a');
      const safeName = pet.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'mascota';
      link.download = `DUI-Impreso-CR80-${safeName}-${pet.duiNumber}.png`;
      link.href = dataUrl;
      link.click();
      setOrderStatusMsg('Hoja lista para imprenta descargada en formato PNG.');
    } catch {
      setOrderStatusMsg('No se pudo exportar la hoja de impresión. Usa el botón Imprimir ahora.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleRequestPhysicalOrder = async () => {
    setOrderStatusMsg(null);
    setSubmittingOrder(true);
    try {
      if (user && user.emailVerified) {
        await syncOwnerPetToFirestore({ ...pet, duiFormat: 'impreso' });
        await createPrintOrder({
          duiId: pet.duiNumber,
          duiNumber: pet.duiNumber,
          petName: pet.name,
          ownerUid: user.uid,
          ownerName: pet.ownerName,
          ownerWhatsapp: pet.ownerWhatsapp,
          department: pet.department,
          municipality: pet.municipality,
          clinicId: pet.issuedByClinicId ?? '',
          deliveryType,
          notes: `Vigencia anual hasta ${formatDateEs(pet.expiresAt)}`,
        });
        setOrderStatusMsg(
          'Orden de DUI Impreso registrada en el sistema. El administrador o tu veterinaria la procesarán.'
        );
      } else {
        setOrderStatusMsg(
          'Inicia sesión con Google para registrar tu orden en línea, o solicítala directamente por WhatsApp.'
        );
      }
    } catch {
      setOrderStatusMsg('No se pudo guardar la orden en línea. Puedes enviarla por WhatsApp.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const whatsappPrintUrl = buildPrintOrderWhatsAppUrl(
    pet,
    deliveryType === 'retiro_veterinaria' ? 'Retiro en veterinaria aliada' : 'Envío a domicilio'
  );

  return (
    <div className="space-y-5">
      {/* Modality Switcher: Option 1 (DUI Digital - NOT an image) vs Option 2 (DUI Impreso) */}
      <div
        role="tablist"
        aria-label="Modalidad del DUI de Mascota"
        className="no-print grid grid-cols-2 gap-2 rounded-2xl bg-slate-200/75 p-1.5 max-w-xl"
      >
        <button
          type="button"
          role="tab"
          aria-selected={pet.duiFormat === 'digital'}
          onClick={() => onChangeFormat('digital')}
          className={`min-h-[46px] flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition whitespace-nowrap ${
            pet.duiFormat === 'digital'
              ? 'bg-white text-[#1E3A8A] shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Smartphone className="h-4 w-4 shrink-0" />
          <span>1. DUI Digital (Interactivo)</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={pet.duiFormat === 'impreso'}
          onClick={() => onChangeFormat('impreso')}
          className={`min-h-[46px] flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition whitespace-nowrap ${
            pet.duiFormat === 'impreso'
              ? 'bg-white text-[#1E3A8A] shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Printer className="h-4 w-4 shrink-0" />
          <span>2. DUI Impreso (Físico)</span>
        </button>
      </div>

      <div className="no-print grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 lg:gap-8 items-start">
        {/* Left Column: Selected Modality View */}
        <section aria-label="Carnet DUI de Mascota" className="space-y-4">
          {pet.isLost && (
            <div
              role="status"
              className="rounded-xl bg-red-600 px-4 py-3 text-white flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-bold leading-tight">Alerta de Extravío activa</p>
                  <p className="text-xs text-red-100">
                    Cualquier persona que escanee el QR verá el aviso de emergencia y tu teléfono directo.
                  </p>
                </div>
              </div>
            </div>
          )}

          {pet.duiFormat === 'digital' ? (
            <>
              {/* Pure Interactive Digital Credential (NOT a static image) */}
              <div className="dui-scene w-full">
                <div
                  className={`dui-card-3d grid w-full ${isFlipped ? 'is-flipped' : ''}`}
                  data-testid="dui-card-3d"
                  data-side={isFlipped ? 'back' : 'front'}
                >
                  <div className="dui-face col-start-1 row-start-1 w-full">
                    <DuiFrontFace pet={pet} publicUrl={publicUrl} />
                  </div>
                  <div className="dui-face dui-face-back col-start-1 row-start-1 w-full">
                    <DuiBackFace pet={pet} publicUrl={publicUrl} />
                  </div>
                </div>
              </div>

              {/* Digital Mode Actions (No image download here — pure interactive credential) */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsFlipped((prev) => !prev)}
                  className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#172554] active:scale-[0.98] transition whitespace-nowrap"
                >
                  <RotateCw className="h-4 w-4" />
                  <span>{isFlipped ? 'Ver anverso' : 'Voltear carnet'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyDigitalLink}
                  className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 active:scale-[0.98] transition whitespace-nowrap"
                >
                  {copiedDigital ? (
                    <>
                      <Check className="h-4 w-4 text-[#10B981]" />
                      <span className="text-[#047857]">Enlace copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-[#1E3A8A]" />
                      <span>Compartir DUI Digital</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onEditPet}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 active:scale-[0.98] transition whitespace-nowrap"
                >
                  <Pencil className="h-4 w-4" />
                  <span>Editar datos</span>
                </button>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                El <strong>DUI Digital</strong> es una credencial interactiva viva en tu teléfono (no una imagen estática): su estado de extravío, alergias y vigencia anual se actualizan al instante. Si necesitas carnet físico o PVC, cambia a la pestaña <strong>2. DUI Impreso</strong>.
              </p>
            </>
          ) : (
            /* Option 2: Printed Physical DUI Workspace */
            <div className="space-y-4">
              <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Vista previa para impresión física (CR80 · 85.6 × 54 mm)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Anverso y reverso listos para impresora de tarjetas PVC o impresión directa con guías de corte.
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#1E3A8A] tabular-nums">
                    Vigencia 1 año
                  </span>
                </div>

                {/* Both faces stacked cleanly with print cut border */}
                <div className="space-y-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4">
                  <DuiFrontFace pet={pet} publicUrl={publicUrl} />
                  <DuiBackFace pet={pet} publicUrl={publicUrl} />
                </div>

                {/* Direct Print + Print Sheet Export */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handlePrintNow}
                    className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#172554] active:scale-[0.98] transition whitespace-nowrap"
                  >
                    <Printer className="h-4 w-4" />
                    <span>Imprimir DUI ahora</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadPrintSheet}
                    disabled={isExporting}
                    className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 transition whitespace-nowrap"
                  >
                    <Download className="h-4 w-4 text-[#1E3A8A]" />
                    <span>{isExporting ? 'Preparando hoja...' : 'Exportar arte imprenta (PNG)'}</span>
                  </button>
                </div>
              </div>

              {/* Request Physical PVC Card Order */}
              <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Solicitar carnet impreso en PVC
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Elige si deseas retirarlo en tu veterinaria aliada o recibirlo a domicilio en El Salvador.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDeliveryType('retiro_veterinaria')}
                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      deliveryType === 'retiro_veterinaria'
                        ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Retiro en veterinaria
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryType('envio_domicilio')}
                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      deliveryType === 'envio_domicilio'
                        ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Envío a domicilio
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={handleRequestPhysicalOrder}
                    disabled={submittingOrder}
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition"
                  >
                    <Printer className="h-4 w-4" />
                    <span>
                      {submittingOrder ? 'Registrando orden...' : 'Registrar orden de impresión'}
                    </span>
                  </button>

                  <a
                    href={whatsappPrintUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#059669] transition"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Pedir impresión por WhatsApp</span>
                  </a>
                </div>

                {orderStatusMsg && (
                  <p role="status" className="text-xs font-medium text-[#1E3A8A]">
                    {orderStatusMsg}
                  </p>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Right Column: Annual Validity Card + Lost Alert + Quick Public Link */}
        <aside className="space-y-4">
          {/* Annual Validity Card */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1E3A8A] shrink-0">
                  <CalendarClock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Vigencia Anual del DUI
                  </h3>
                  <p className="text-xs text-slate-500">Renovación obligatoria cada 12 meses</p>
                </div>
              </div>
              <span
                className={`shrink-0 inline-flex items-center rounded-lg border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                  validity.status === 'vigente'
                    ? 'bg-emerald-50 text-[#047857] border-emerald-200'
                    : validity.status === 'por_vencer'
                    ? 'bg-amber-50 text-[#B45309] border-amber-200'
                    : 'bg-red-50 text-[#B91C1C] border-red-200'
                }`}
              >
                {validity.shortLabel}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
              <div>
                <p className="text-slate-500">Fecha de emisión</p>
                <p className="mt-0.5 font-mono font-semibold text-slate-800 tabular-nums">
                  {formatDateEs(pet.issuedAt)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Vence el</p>
                <p className="mt-0.5 font-mono font-semibold text-[#1E3A8A] tabular-nums">
                  {formatDateEs(pet.expiresAt)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onRenewAnnual}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#1E3A8A]" />
              <span>Renovar vigencia anual (+1 año)</span>
            </button>
          </div>

          {/* Prominent Lost Alert Toggle Card */}
          <div
            className={`rounded-2xl border p-5 transition-colors ${
              pet.isLost ? 'bg-red-50/70 border-red-200' : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Alerta de Extravío
                </h3>
                <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                  Activa el modo emergencia para mostrar un aviso rojo con llamada directa y WhatsApp en la ficha pública QR.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={pet.isLost}
                aria-label="Activar Alerta de Extravío"
                onClick={() => onToggleLost(!pet.isLost)}
                className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                  pet.isLost ? 'bg-[#EF4444]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
                    pet.isLost ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-200/70 flex items-center justify-between text-xs">
              <span className="text-slate-500">Estado actual en la placa QR</span>
              <span
                className={`font-semibold ${
                  pet.isLost ? 'text-[#B91C1C]' : 'text-[#047857]'
                }`}
              >
                {pet.isLost ? 'Extraviado (Urgente)' : 'En casa · Seguro'}
              </span>
            </div>
          </div>

          {/* Summary & Direct Public Preview Card */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-slate-900">
                Ficha pública compartible
              </h3>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {pet.duiNumber}
              </span>
            </div>

            <div className="space-y-2.5 text-sm text-slate-700">
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-[#1E3A8A] shrink-0" />
                <span>
                  {pet.municipality}, {pet.department}
                </span>
              </div>
              <div className="flex items-center gap-2.5 tabular-nums">
                <Phone className="h-4 w-4 text-[#10B981] shrink-0" />
                <span>
                  {pet.ownerName} · {formatSalvadorPhone(pet.ownerWhatsapp)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenPublicPreview}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#1E3A8A]/20 bg-[#EFF6FF] px-4 py-2.5 text-sm font-semibold text-[#1E3A8A] hover:bg-[#DBEAFE] transition whitespace-nowrap"
            >
              <ExternalLink className="h-4 w-4" />
              <span>Ver ficha pública de emergencia</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Print-Only CR80 Sheet (visible ONLY during window.print()) */}
      <div className="hidden print-only-sheet p-4 space-y-6 bg-white">
        <div className="border-b border-slate-300 pb-3 flex items-center justify-between">
          <div>
            <p className="font-display text-base font-extrabold text-[#1E3A8A]">
              HuellaCare El Salvador · Hoja Oficial de Impresión DUI (Vigencia Anual)
            </p>
            <p className="text-xs text-slate-600">
              Recorta por las líneas punteadas (formato estándar CR80) y lamina en frío o imprime en tarjeta PVC.
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-[#1E3A8A]">{pet.duiNumber}</span>
        </div>
        <div className="grid grid-cols-1 gap-6 max-w-[540px] mx-auto">
          <div className="border border-dashed border-slate-400 p-3 rounded-2xl">
            <DuiFrontFace pet={pet} publicUrl={publicUrl} />
          </div>
          <div className="border border-dashed border-slate-400 p-3 rounded-2xl">
            <DuiBackFace pet={pet} publicUrl={publicUrl} />
          </div>
        </div>
      </div>

      {/* Off-Screen Export Sheet strictly for Option 2 (Printed Art PNG) */}
      <div
        aria-hidden="true"
        className="no-print fixed -left-[9999px] top-0 pointer-events-none select-none"
      >
        <div ref={printExportRef} className="w-[540px] bg-white p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <span className="font-display text-sm font-bold text-[#1E3A8A]">
              HuellaCare El Salvador · Arte Impresión DUI (Vigencia Anual)
            </span>
            <span className="font-mono text-xs text-slate-600">{pet.duiNumber}</span>
          </div>
          <DuiFrontFace pet={pet} publicUrl={publicUrl} />
          <DuiBackFace pet={pet} publicUrl={publicUrl} />
        </div>
      </div>
    </div>
  );
};

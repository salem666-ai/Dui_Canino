import React, { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { toPng } from 'html-to-image';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  PawPrint,
  Printer,
  Ruler,
} from 'lucide-react';
import { PetProfile } from '../types/pet';
import { buildPublicProfileUrl } from '../utils/qrCodec';

interface QrPlateViewProps {
  pet: PetProfile;
  onOpenPublicPreview: () => void;
}

type PlateSizePreset = 'perro' | 'gato';

export const QrPlateView: React.FC<QrPlateViewProps> = ({
  pet,
  onOpenPublicPreview,
}) => {
  const [sizePreset, setSizePreset] = useState<PlateSizePreset>(
    pet.species === 'Gato' ? 'gato' : 'perro'
  );
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const plateRef = useRef<HTMLDivElement>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://huellacare.pages.dev';
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  const publicUrl = buildPublicProfileUrl(pet, origin, pathname);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setFeedback('Copia el enlace directamente desde la vista previa pública.');
    }
  };

  const handleDownloadPlate = async () => {
    if (!plateRef.current) return;
    setDownloading(true);
    setFeedback(null);
    try {
      const dataUrl = await toPng(plateRef.current, {
        cacheBust: true,
        pixelRatio: 3,
        backgroundColor: '#FFFFFF',
      });
      const link = document.createElement('a');
      const safeName = pet.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'mascota';
      link.download = `Placa-QR-HuellaCare-${safeName}-${pet.duiNumber}.png`;
      link.href = dataUrl;
      link.click();
      setFeedback('Placa QR descargada en alta resolución (PNG).');
    } catch {
      setFeedback('No se pudo exportar la placa QR. Intenta nuevamente.');
    } finally {
      setDownloading(false);
    }
  };

  const dimensionLabel = sizePreset === 'perro' ? '2.0 × 2.0 cm' : '1.5 × 1.5 cm';
  const tagSubtitle =
    sizePreset === 'perro'
      ? 'Recomendado para placa metálica o acrílica de perro'
      : 'Formato compacto ideal para collar ligero de gato';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
          QR y Placa Imprimible
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Listo para grabar con láser en placa metálica o imprimir y plastificar para el collar de {pet.name}.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-6 items-start">
        {/* Left: Printable Plate Visual */}
        <section className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col items-center">
          {/* Size Preset Selector */}
          <div className="mb-5 inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setSizePreset('perro')}
              className={`min-h-[40px] rounded-lg px-4 text-xs font-semibold transition whitespace-nowrap ${
                sizePreset === 'perro'
                  ? 'bg-white text-[#1E3A8A] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Perros · 2 × 2 cm
            </button>
            <button
              type="button"
              onClick={() => setSizePreset('gato')}
              className={`min-h-[40px] rounded-lg px-4 text-xs font-semibold transition whitespace-nowrap ${
                sizePreset === 'gato'
                  ? 'bg-white text-[#1E3A8A] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Gatos · 1.5 × 1.5 cm
            </button>
          </div>

          {/* Printable Plate Capture Node */}
          <div
            ref={plateRef}
            className="w-full max-w-[300px] rounded-3xl bg-white border-2 border-slate-900 p-6 flex flex-col items-center text-center"
          >
            {/* Ring hole visual */}
            <div className="h-3.5 w-3.5 rounded-full border-2 border-slate-400 bg-slate-50 mb-3" />

            <div className="flex items-center gap-1.5 text-[#1E3A8A]">
              <PawPrint className="h-4 w-4" />
              <span className="font-display text-xs font-extrabold tracking-wider">
                HUELLACARE SV
              </span>
            </div>

            <p className="mt-1 text-[11px] font-semibold text-slate-700">
              ESCANEAME SI ME PIERDO
            </p>

            <div className="my-4 rounded-xl bg-white p-2 border border-slate-200">
              <QRCodeSVG
                value={publicUrl}
                size={sizePreset === 'perro' ? 184 : 156}
                level="L"
                bgColor="#FFFFFF"
                fgColor="#0F172A"
              />
            </div>

            <p className="font-display text-base font-extrabold text-slate-900 leading-tight">
              {pet.name}
            </p>
            <p className="mt-1 font-mono text-xs font-semibold tracking-wider text-[#1E3A8A] tabular-nums">
              {pet.duiNumber}
            </p>
          </div>

          <p className="mt-4 text-xs text-slate-500 text-center">
            Medida sugerida del código QR: <strong className="font-mono text-slate-800">{dimensionLabel}</strong>
          </p>
          <p className="mt-0.5 text-xs text-slate-500 text-center">{tagSubtitle}</p>

          {/* Plate Actions */}
          <div className="mt-5 w-full flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleDownloadPlate}
              disabled={downloading}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#172554] active:scale-[0.98] disabled:opacity-60 transition whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>{downloading ? 'Exportando...' : 'Descargar Placa (PNG)'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenPublicPreview}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#1E3A8A]/25 bg-[#EFF6FF] px-4 py-2.5 text-sm font-semibold text-[#1E3A8A] hover:bg-[#DBEAFE] transition whitespace-nowrap"
            >
              <ExternalLink className="h-4 w-4" />
              <span>Probar ficha pública</span>
            </button>
          </div>

          {feedback && (
            <p role="status" className="mt-3 text-xs font-medium text-[#047857]">
              {feedback}
            </p>
          )}
        </section>

        {/* Right: Print Guide & Shareable Link Info */}
        <aside className="space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1E3A8A]">
                <Ruler className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Guía de impresión y grabado
                </h2>
                <p className="text-xs text-slate-500">Para lectura rápida desde cualquier celular</p>
              </div>
            </div>

            <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed pt-1">
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-bold text-[#1E3A8A] mt-0.5">01.</span>
                <span>
                  <strong>Perros (2 × 2 cm mínimo):</strong> Ideal para placas de acero inoxidable, aluminio anodizado o PVC laminado.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-bold text-[#1E3A8A] mt-0.5">02.</span>
                <span>
                  <strong>Gatos y razas mini (1.5 × 1.5 cm):</strong> Conserva el margen blanco alrededor del QR para que la cámara enfoque sin reflejos.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-bold text-[#1E3A8A] mt-0.5">03.</span>
                <span>
                  <strong>Si actualizas tu WhatsApp o activas Alerta de Extravío:</strong> Descarga el nuevo QR si deseas imprimir una placa actualizada, o comparte el enlace directo por redes sociales.
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#047857]">
                <Printer className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Enlace directo de emergencia
                </h2>
                <p className="text-xs text-slate-500">
                  Funciona en cualquier navegador sin cuentas ni registro
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 font-mono text-[11px] text-slate-600 break-all line-clamp-3">
              {publicUrl}
            </div>

            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[#10B981]" />
                  <span className="text-[#047857]">Enlace copiado al portapapeles</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-slate-500" />
                  <span>Copiar enlace de ficha pública</span>
                </>
              )}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};

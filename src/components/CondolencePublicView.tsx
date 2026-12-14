import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toPng } from 'html-to-image';
import { ArrowLeft, Download, Heart, PawPrint } from 'lucide-react';
import { PetProfile } from '../types/pet';
import { decodeCondolenceCardParam } from '../utils/qrCodec';
import { CondolenceCardPreview } from './CondolenceCardPreview';

interface CondolencePublicViewProps {
  localPets: PetProfile[];
}

export const CondolencePublicView: React.FC<CondolencePublicViewProps> = ({
  localPets,
}) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const card = useMemo(
    () => decodeCondolenceCardParam(searchParams.get('d')),
    [searchParams]
  );

  const matchedLocalPet = useMemo(() => {
    if (!card) return undefined;
    return localPets.find(
      (p) => p.duiNumber.toUpperCase() === card.duiNumber.toUpperCase()
    );
  }, [card, localPets]);

  const handleDownloadPng = async () => {
    if (!cardRef.current || !card) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#FCFBF7',
      });
      const link = document.createElement('a');
      link.download = `Condolencias-${card.petName.replace(/\s+/g, '_')}-${card.duiNumber}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Error al descargar tarjeta de condolencias:', err);
    } finally {
      setDownloading(false);
    }
  };

  if (!card) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl bg-white border border-slate-200 p-6 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
            <Heart className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-bold text-slate-900">
            Tarjeta de condolencias no disponible
          </h1>
          <p className="text-sm text-slate-600">
            El enlace de esta tarjeta de homenaje está incompleto o vencido.
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#172554]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Ir a HuellaCare</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#F7F4EC] via-[#F8FAFC] to-slate-100 px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-xl space-y-6">
        {/* Top subtle brand bar */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 font-display text-sm font-extrabold text-[#1E3A8A] whitespace-nowrap shrink-0"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1E3A8A] text-emerald-300 shrink-0">
              <PawPrint className="h-3.5 w-3.5" />
            </span>
            <span>HuellaCare</span>
          </button>
          <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">
            Tarjeta de Condolencias
          </span>
        </div>

        {/* Memorial Card */}
        <CondolenceCardPreview
          ref={cardRef}
          card={card}
          photoSrc={matchedLocalPet?.photoDataUrl || card.photoUrl}
        />

        {/* Save PNG action */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownloadPng()}
            className="w-full sm:w-auto inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-5 py-3 text-sm font-bold text-white hover:bg-[#172554] transition disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            <span>{downloading ? 'Generando imagen...' : 'Guardar tarjeta de recuerdo (PNG)'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toPng } from 'html-to-image';
import {
  Archive,
  CheckCircle2,
  Download,
  ExternalLink,
  Heart,
  ImagePlus,
  Loader2,
  MessageCircle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  archiveDuiRecordFirestore,
  deleteDuiRecordFirestore,
  markCondolenceSentFirestore,
  markDuiDeceasedFirestore,
} from '../services/firestoreService';
import { CondolenceCardPayload, FirestoreDuiRecord, PetProfile } from '../types/pet';
import { resizePetPhotoToJpeg } from '../utils/imageResize';
import {
  buildCondolenceWhatsAppUrl,
  buildDefaultCondolenceMessage,
  CONDOLENCE_TEMPLATES,
  formatDateEs,
  formatSalvadorPhone,
  toIsoDateString,
} from '../utils/petLogic';
import { buildCondolenceCardUrl, encodeCondolenceCardParam } from '../utils/qrCodec';
import { CondolenceCardPreview } from './CondolenceCardPreview';

interface MemorialCondolencePanelProps {
  duis: FirestoreDuiRecord[];
  localPets: PetProfile[];
  defaultSenderName: string;
  initialSelectedDuiId?: string | null;
  canDelete?: boolean;
  onRecordsChanged: () => Promise<void>;
}

export const MemorialCondolencePanel: React.FC<MemorialCondolencePanelProps> = ({
  duis,
  localPets,
  defaultSenderName,
  initialSelectedDuiId,
  canDelete = true,
  onRecordsChanged,
}) => {
  const navigate = useNavigate();
  const cardRef = useRef<HTMLDivElement>(null);

  // Merge Firestore DUIs with any local pets not yet in Firestore so the studio always has selectable DUIs
  const selectablePets = useMemo(() => {
    const byDui = new Map<string, { record: FirestoreDuiRecord; isLocalOnly: boolean; localPhoto?: string }>();

    for (const d of duis) {
      const localMatch = localPets.find(
        (lp) => lp.duiNumber.toUpperCase() === d.duiNumber.toUpperCase()
      );
      byDui.set(d.duiNumber.toUpperCase(), {
        record: d,
        isLocalOnly: false,
        localPhoto: localMatch?.photoDataUrl || d.photoUrl,
      });
    }

    for (const lp of localPets) {
      const key = lp.duiNumber.toUpperCase();
      if (!byDui.has(key)) {
        byDui.set(key, {
          isLocalOnly: true,
          localPhoto: lp.photoDataUrl,
          record: {
            id: lp.duiNumber,
            duiNumber: lp.duiNumber,
            ownerUid: '',
            ownerName: lp.ownerName,
            ownerWhatsapp: lp.ownerWhatsapp,
            name: lp.name,
            species: lp.species,
            breed: lp.breed,
            sex: lp.sex,
            sterilized: lp.sterilized,
            birthDate: lp.birthDate,
            colorMarkings: lp.colorMarkings,
            department: lp.department,
            municipality: lp.municipality,
            weightKg: lp.weightKg,
            allergies: lp.allergies,
            medicalNotes: lp.medicalNotes,
            isLost: false,
            duiFormat: lp.duiFormat,
            issuedAt: lp.issuedAt,
            expiresAt: lp.expiresAt,
            validityYears: 1,
            issuedByClinicId: lp.issuedByClinicId || '',
            issuedByClinicName: lp.issuedByClinicName || 'HuellaCare El Salvador',
            healthRecordsCount: lp.healthRecords.length,
            recordStatus: lp.recordStatus ?? 'activo',
            deceasedAt: lp.deceasedAt,
            condolenceMessage: lp.condolenceMessage,
            condolenceSentAt: lp.condolenceSentAt,
            photoUrl:
              lp.photoDataUrl && !lp.photoDataUrl.startsWith('data:')
                ? lp.photoDataUrl
                : undefined,
          },
        });
      }
    }

    return Array.from(byDui.values());
  }, [duis, localPets]);

  const [selectedDuiNumber, setSelectedDuiNumber] = useState<string>(
    () => initialSelectedDuiId || selectablePets[0]?.record.duiNumber || ''
  );
  const [deceasedAt, setDeceasedAt] = useState<string>(() =>
    toIsoDateString(new Date(), false)
  );
  const [senderName, setSenderName] = useState<string>(defaultSenderName);
  const [message, setMessage] = useState<string>('');
  const [customPhotoDataUrl, setCustomPhotoDataUrl] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (initialSelectedDuiId) {
      setSelectedDuiNumber(initialSelectedDuiId);
    }
  }, [initialSelectedDuiId]);

  const activeEntry = useMemo(
    () =>
      selectablePets.find(
        (item) => item.record.duiNumber.toUpperCase() === selectedDuiNumber.toUpperCase()
      ) ?? selectablePets[0],
    [selectablePets, selectedDuiNumber]
  );

  useEffect(() => {
    if (!activeEntry) return;
    const rec = activeEntry.record;
    setDeceasedAt(rec.deceasedAt || toIsoDateString(new Date(), false));
    setMessage(
      rec.condolenceMessage || buildDefaultCondolenceMessage(rec.name, rec.ownerName)
    );
    setCustomPhotoDataUrl('');
  }, [activeEntry?.record.duiNumber]);

  const resolvedPhoto =
    customPhotoDataUrl || activeEntry?.localPhoto || activeEntry?.record.photoUrl || '';

  const cardPayload: CondolenceCardPayload | null = useMemo(() => {
    if (!activeEntry) return null;
    const rec = activeEntry.record;
    return {
      duiNumber: rec.duiNumber,
      petName: rec.name,
      species: rec.species,
      breed: rec.breed,
      ownerName: rec.ownerName,
      birthDate: rec.birthDate,
      deceasedAt,
      message: message.trim() || buildDefaultCondolenceMessage(rec.name, rec.ownerName),
      senderName: senderName.trim() || defaultSenderName,
      photoUrl:
        resolvedPhoto && !resolvedPhoto.startsWith('data:') && resolvedPhoto.length <= 500
          ? resolvedPhoto
          : undefined,
    };
  }, [activeEntry, deceasedAt, message, senderName, defaultSenderName, resolvedPhoto]);

  const shareUrl = useMemo(() => {
    if (!cardPayload || typeof window === 'undefined') return '';
    return buildCondolenceCardUrl(
      cardPayload,
      window.location.origin,
      window.location.pathname
    );
  }, [cardPayload]);

  const whatsAppUrl = useMemo(() => {
    if (!cardPayload || !activeEntry) return '#';
    return buildCondolenceWhatsAppUrl({
      ownerName: activeEntry.record.ownerName,
      ownerWhatsapp: activeEntry.record.ownerWhatsapp,
      petName: activeEntry.record.name,
      duiNumber: activeEntry.record.duiNumber,
      condolenceMessage: cardPayload.message,
      cardUrl: shareUrl,
      senderName: cardPayload.senderName,
    });
  }, [cardPayload, activeEntry, shareUrl]);

  const deceasedRecords = useMemo(
    () => duis.filter((d) => d.recordStatus === 'fallecido'),
    [duis]
  );

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const resized = await resizePetPhotoToJpeg(file);
      setCustomPhotoDataUrl(resized);
    } catch {
      setErrorMsg('No se pudo procesar la foto seleccionada.');
    }
  };

  const handleSaveDeceased = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEntry || !cardPayload) return;
    setErrorMsg(null);
    setFeedback(null);

    if (activeEntry.isLocalOnly) {
      setFeedback(
        `Tarjeta de condolencias lista para ${activeEntry.record.name}. Ya puedes descargarla con su foto o enviarla por WhatsApp al dueño.`
      );
      return;
    }

    setSaving(true);
    try {
      await markDuiDeceasedFirestore({
        duiId: activeEntry.record.id,
        deceasedAt,
        condolenceMessage: cardPayload.message,
        photoUrl: cardPayload.photoUrl,
      });
      await onRecordsChanged();
      setFeedback(
        `Fallecimiento de ${activeEntry.record.name} registrado en el expediente. Ya puedes enviar la tarjeta de condolencias por WhatsApp.`
      );
    } catch (err) {
      console.error(err);
      setErrorMsg('No se pudo guardar el registro de fallecimiento en Firestore.');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkSentOnWhatsApp = async () => {
    if (!activeEntry || activeEntry.isLocalOnly) return;
    try {
      if (activeEntry.record.recordStatus !== 'fallecido' && cardPayload) {
        await markDuiDeceasedFirestore({
          duiId: activeEntry.record.id,
          deceasedAt,
          condolenceMessage: cardPayload.message,
          photoUrl: cardPayload.photoUrl,
          markSentToday: true,
        });
      } else {
        await markCondolenceSentFirestore(activeEntry.record.id);
      }
      await onRecordsChanged();
    } catch (err) {
      console.warn('No se pudo marcar envío de condolencias:', err);
    }
  };

  const handleDownloadPng = async () => {
    if (!cardRef.current || !cardPayload) return;
    setDownloading(true);
    setErrorMsg(null);
    try {
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#FCFBF7',
      });
      const link = document.createElement('a');
      link.download = `Condolencias-${cardPayload.petName.replace(/\s+/g, '_')}-${cardPayload.duiNumber}.png`;
      link.href = dataUrl;
      link.click();
      setFeedback(
        'Tarjeta descargada en PNG con la foto del DUI. Puedes adjuntarla directamente en el chat de WhatsApp.'
      );
    } catch (err) {
      console.error(err);
      setErrorMsg('No se pudo generar la imagen PNG de la tarjeta.');
    } finally {
      setDownloading(false);
    }
  };

  const handleArchiveMemorial = async (dui: FirestoreDuiRecord) => {
    setBusyId(dui.id);
    setErrorMsg(null);
    try {
      await archiveDuiRecordFirestore(dui.id, 'Expediente memorial archivado');
      await onRecordsChanged();
      setFeedback(`Registro de ${dui.name} movido a archivados.`);
    } catch (err) {
      console.error(err);
      setErrorMsg('No se pudo archivar el registro.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteMemorial = async (dui: FirestoreDuiRecord) => {
    setBusyId(dui.id);
    setErrorMsg(null);
    try {
      await deleteDuiRecordFirestore(dui.id);
      setConfirmDeleteId(null);
      await onRecordsChanged();
      setFeedback(`Registro de ${dui.name} eliminado permanentemente.`);
    } catch (err) {
      console.error(err);
      setErrorMsg('No se pudo eliminar el registro.');
    } finally {
      setBusyId(null);
    }
  };

  if (!activeEntry || !cardPayload) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
        No hay DUIs disponibles todavía para generar una tarjeta de condolencias.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
          Registro de Fallecimiento y Tarjeta Digital de Condolencias
        </h2>
        <p className="text-xs sm:text-sm text-slate-600">
          Registra con respeto la partida de una mascota y envía al dueño una tarjeta digital personalizada con la foto de su DUI por WhatsApp.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs sm:text-sm font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs sm:text-sm font-medium text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Studio 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Form */}
        <form
          onSubmit={(e) => void handleSaveDeceased(e)}
          className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-sm"
        >
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Seleccionar mascota por DUI
            </label>
            <select
              value={activeEntry.record.duiNumber}
              onChange={(e) => setSelectedDuiNumber(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-[#1E3A8A] focus:outline-none"
            >
              {selectablePets.map(({ record, isLocalOnly }) => (
                <option key={record.duiNumber} value={record.duiNumber}>
                  {record.name} ({record.duiNumber}) — Dueño: {record.ownerName}
                  {record.recordStatus === 'fallecido' ? ' · Memorial' : ''}
                  {isLocalOnly ? ' · Local' : ''}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500">
              WhatsApp del dueño:{' '}
              <span className="font-mono font-semibold text-slate-700">
                {formatSalvadorPhone(activeEntry.record.ownerWhatsapp)}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Fecha de fallecimiento
              </label>
              <input
                type="date"
                required
                value={deceasedAt}
                onChange={(e) => setDeceasedAt(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Firma / Remitente
              </label>
              <input
                type="text"
                maxLength={80}
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Clínica o Familia HuellaCare"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>
          </div>

          {/* Photo override / verify registered DUI photo */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800">
                Foto registrada en el DUI
              </p>
              <p className="text-[11px] text-slate-500">
                {resolvedPhoto
                  ? 'Foto cargada en la tarjeta de condolencias.'
                  : 'Sin foto vinculada aún. Puedes adjuntar una foto para la tarjeta PNG.'}
              </p>
            </div>
            <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition">
              <ImagePlus className="h-3.5 w-3.5 text-[#1E3A8A]" />
              <span>{resolvedPhoto ? 'Cambiar foto' : 'Adjuntar foto'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void handlePhotoUpload(e)}
                className="hidden"
              />
            </label>
          </div>

          {/* Templates */}
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-slate-700">
              Plantillas de mensaje de pésame
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CONDOLENCE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() =>
                    setMessage(
                      tpl.buildText(activeEntry.record.name, activeEntry.record.ownerName)
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 transition"
                >
                  <Sparkles className="h-3 w-3 text-amber-600" />
                  <span>{tpl.title}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Editable message */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-700">
                Palabras y mensaje de condolencias
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {message.length}/420
              </span>
            </div>
            <textarea
              rows={4}
              maxLength={420}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm leading-relaxed focus:border-[#1E3A8A] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#172554] transition disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Heart className="h-4 w-4" />
            )}
            <span>
              {activeEntry.isLocalOnly
                ? 'Preparar tarjeta de condolencias'
                : 'Registrar fallecimiento en expediente'}
            </span>
          </button>
        </form>

        {/* Right: Live Digital Condolence Card Preview + WhatsApp & PNG Actions */}
        <div className="lg:col-span-6 space-y-4">
          <CondolenceCardPreview
            ref={cardRef}
            card={cardPayload}
            photoSrc={resolvedPhoto}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void handleMarkSentOnWhatsApp()}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-700 transition"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>Enviar por WhatsApp</span>
            </a>

            <button
              type="button"
              disabled={downloading}
              onClick={() => void handleDownloadPng()}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50 transition disabled:opacity-60"
            >
              <Download className="h-4 w-4 shrink-0 text-[#1E3A8A]" />
              <span>{downloading ? 'Exportando...' : 'Descargar con foto (PNG)'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              const token = encodeCondolenceCardParam(cardPayload);
              navigate(`/condolencias?d=${token}`);
            }}
            className="w-full inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[#1E3A8A]" />
            <span>Abrir vista previa de la tarjeta digital compartible</span>
          </button>
        </div>
      </div>

      {/* Registered Memorials List */}
      <div className="space-y-3 pt-2">
        <h3 className="font-display text-base font-bold text-slate-900">
          Mascotas fallecidas registradas ({deceasedRecords.length})
        </h3>
        {deceasedRecords.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-xs sm:text-sm text-slate-500">
            Aún no hay fallecimientos registrados en la nube. Selecciona una mascota arriba para registrar su homenaje y enviar la tarjeta al dueño.
          </div>
        ) : (
          <div className="space-y-2.5">
            {deceasedRecords.map((rec) => {
              const isBusy = busyId === rec.id;
              return (
                <div
                  key={rec.id}
                  className="rounded-2xl bg-white border border-amber-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#1E3A8A] tabular-nums">
                        {rec.duiNumber}
                      </span>
                      <span className="font-display text-base font-bold text-slate-900">
                        {rec.name}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                        <Heart className="h-3 w-3" />
                        Memorial
                      </span>
                      {rec.condolenceSentAt && (
                        <span className="inline-flex items-center rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          Condolencias enviadas ({formatDateEs(rec.condolenceSentAt)})
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">
                      Dueño: <span className="font-semibold">{rec.ownerName}</span> (
                      {formatSalvadorPhone(rec.ownerWhatsapp)}) · Fallecimiento:{' '}
                      {rec.deceasedAt ? formatDateEs(rec.deceasedAt) : 'Registrado'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedDuiNumber(rec.duiNumber)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Tarjeta / WhatsApp</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleArchiveMemorial(rec)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <Archive className="h-3.5 w-3.5" />
                      <span>Archivar</span>
                    </button>

                    {canDelete &&
                      (confirmDeleteId === rec.id ? (
                        <div className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDeleteMemorial(rec)}
                            className="text-xs font-bold text-red-700 hover:underline"
                          >
                            Confirmar borrado
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-xs font-semibold text-slate-600 hover:underline"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(rec.id)}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Eliminar</span>
                        </button>
                      ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

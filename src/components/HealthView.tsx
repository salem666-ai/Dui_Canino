import React, { useState } from 'react';
import {
  AlertCircle,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Plus,
  Scale,
  ShieldAlert,
  Syringe,
  Trash2,
  X,
} from 'lucide-react';
import { COMMON_ANTIPULGAS, COMMON_VACCINES } from '../data/elSalvador';
import {
  HealthFrequency,
  HealthRecord,
  HealthRecordCategory,
  PetProfile,
} from '../types/pet';
import {
  buildGoogleCalendarUrl,
  calculateNextDueDate,
  evaluateHealthStatus,
  formatDateEs,
  summarizeHealthRecords,
  toIsoDateString,
} from '../utils/petLogic';

interface HealthViewProps {
  pet: PetProfile;
  onUpdatePet: (updated: PetProfile) => void;
}

export const HealthView: React.FC<HealthViewProps> = ({ pet, onUpdatePet }) => {
  const [filter, setFilter] = useState<'todos' | HealthRecordCategory>('todos');
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Inline weight & allergies edit states
  const [editingWeight, setEditingWeight] = useState(false);
  const [weightInput, setWeightInput] = useState(String(pet.weightKg));
  const [editingAllergies, setEditingAllergies] = useState(false);
  const [allergiesInput, setAllergiesInput] = useState(pet.allergies);
  const [notesInput, setNotesInput] = useState(pet.medicalNotes);

  // New health record form states
  const [category, setCategory] = useState<HealthRecordCategory>('vacuna');
  const [recordName, setRecordName] = useState(COMMON_VACCINES[0]);
  const [customName, setCustomName] = useState('');
  const [appliedDate, setAppliedDate] = useState(toIsoDateString(new Date(), false));
  const [frequency, setFrequency] = useState<HealthFrequency>('Anual');
  const [recordNotes, setRecordNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const summary = summarizeHealthRecords(pet);

  const filteredRecords = pet.healthRecords
    .filter((r) => (filter === 'todos' ? true : r.category === filter))
    .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate));

  const handleSaveWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseFloat(weightInput.replace(',', '.'));
    if (Number.isNaN(parsed) || parsed <= 0 || parsed > 150) return;
    onUpdatePet({
      ...pet,
      weightKg: Math.round(parsed * 10) / 10,
      updatedAt: new Date().toISOString(),
    });
    setEditingWeight(false);
  };

  const handleSaveAllergies = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdatePet({
      ...pet,
      allergies: allergiesInput.trim(),
      medicalNotes: notesInput.trim(),
      updatedAt: new Date().toISOString(),
    });
    setEditingAllergies(false);
  };

  const handleCategorySwitch = (nextCat: HealthRecordCategory) => {
    setCategory(nextCat);
    setRecordName(nextCat === 'vacuna' ? COMMON_VACCINES[0] : COMMON_ANTIPULGAS[0]);
    setFrequency(nextCat === 'vacuna' ? 'Anual' : 'Mensual');
    setCustomName('');
  };

  const handleAddRecord = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const finalName = recordName === '__otro__' ? customName.trim() : recordName;
    if (!finalName) {
      setFormError('Escribe el nombre de la vacuna o tratamiento.');
      return;
    }
    if (!appliedDate) {
      setFormError('Selecciona la fecha de aplicación.');
      return;
    }

    const nextDueDate = calculateNextDueDate(appliedDate, frequency);
    const newRecord: HealthRecord = {
      id: `hr-${Date.now()}`,
      category,
      name: finalName,
      appliedDate,
      frequency,
      nextDueDate,
      notes: recordNotes.trim() || undefined,
    };

    onUpdatePet({
      ...pet,
      healthRecords: [newRecord, ...pet.healthRecords],
      updatedAt: new Date().toISOString(),
    });
    setIsAddOpen(false);
    setCustomName('');
    setRecordNotes('');
  };

  const handleDeleteRecord = (id: string) => {
    onUpdatePet({
      ...pet,
      healthRecords: pet.healthRecords.filter((r) => r.id !== id),
      updatedAt: new Date().toISOString(),
    });
  };

  const presets = category === 'vacuna' ? COMMON_VACCINES : COMMON_ANTIPULGAS;
  const previewNextDue = appliedDate ? calculateNextDueDate(appliedDate, frequency) : '';

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Cartilla de Salud de {pet.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            <span>{summary.alDia} al día</span>
            <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
            <span className={summary.proximo > 0 ? 'font-semibold text-[#B45309]' : ''}>
              {summary.proximo} próximo{summary.proximo === 1 ? '' : 's'}
            </span>
            <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
            <span className={summary.vencido > 0 ? 'font-semibold text-[#B91C1C]' : ''}>
              {summary.vencido} vencido{summary.vencido === 1 ? '' : 's'}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#172554] active:scale-[0.98] transition whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Registrar vacuna o antipulgas</span>
        </button>
      </div>

      {/* Top 2 Summary Cards: Weight + Allergies / Medical Notes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Weight Card */}
        <section className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1E3A8A]">
                <Scale className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold text-slate-900">Peso actual</h2>
                <p className="text-xs text-slate-500">Referencia para dosis antipulgas</p>
              </div>
            </div>
            {!editingWeight && (
              <button
                type="button"
                onClick={() => {
                  setWeightInput(String(pet.weightKg));
                  setEditingWeight(true);
                }}
                className="min-h-[40px] rounded-lg px-3 text-xs font-semibold text-[#1E3A8A] hover:bg-[#EFF6FF] transition"
              >
                Actualizar
              </button>
            )}
          </div>

          {editingWeight ? (
            <form onSubmit={handleSaveWeight} className="mt-4 flex items-center gap-2">
              <label htmlFor="weight-kg-input" className="sr-only">
                Peso en kilogramos
              </label>
              <input
                id="weight-kg-input"
                type="number"
                step="0.1"
                min="0.2"
                max="150"
                required
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="w-28 min-h-[44px] rounded-xl border border-slate-300 px-3 text-base font-mono font-semibold text-slate-900 tabular-nums focus:border-[#1E3A8A] focus:outline-none"
              />
              <span className="text-sm font-semibold text-slate-600">kg</span>
              <button
                type="submit"
                className="ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#1E3A8A] px-3.5 text-xs font-semibold text-white hover:bg-[#172554]"
              >
                <Check className="h-4 w-4" />
                <span>Guardar</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingWeight(false)}
                aria-label="Cancelar edición de peso"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <div className="mt-4 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
                {pet.weightKg.toFixed(1)}
              </span>
              <span className="text-sm font-semibold text-slate-500">kg</span>
            </div>
          )}
        </section>

        {/* Allergies & Medical Notes Card */}
        <section className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-[#B45309]">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold text-slate-900">
                  Alergias y notas médicas
                </h2>
                <p className="text-xs text-slate-500">Se muestran en el reverso del DUI y QR</p>
              </div>
            </div>
            {!editingAllergies && (
              <button
                type="button"
                onClick={() => {
                  setAllergiesInput(pet.allergies);
                  setNotesInput(pet.medicalNotes);
                  setEditingAllergies(true);
                }}
                className="min-h-[40px] rounded-lg px-3 text-xs font-semibold text-[#1E3A8A] hover:bg-[#EFF6FF] transition"
              >
                Editar
              </button>
            )}
          </div>

          {editingAllergies ? (
            <form onSubmit={handleSaveAllergies} className="mt-3 space-y-2.5">
              <div>
                <label htmlFor="health-allergies-input" className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Alergias críticas
                </label>
                <input
                  id="health-allergies-input"
                  type="text"
                  maxLength={120}
                  value={allergiesInput}
                  onChange={(e) => setAllergiesInput(e.target.value)}
                  placeholder="Ej. Pollo procesado, penicilina..."
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="health-notes-input" className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Notas veterinarias
                </label>
                <input
                  id="health-notes-input"
                  type="text"
                  maxLength={120}
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="Ej. Toma vitamina diaria, dócil con niños"
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingAllergies(false)}
                  className="min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] rounded-lg bg-[#1E3A8A] px-3.5 text-xs font-semibold text-white hover:bg-[#172554]"
                >
                  Guardar
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-3 space-y-1.5 text-sm">
              <p className="font-medium text-slate-900">
                {pet.allergies.trim() || 'Sin alergias registradas.'}
              </p>
              {pet.medicalNotes.trim() && (
                <p className="text-xs text-slate-600 leading-relaxed">{pet.medicalNotes}</p>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Filter Bar + Health Records List */}
      <section className="space-y-4" aria-label="Historial de vacunas y antipulgas">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 p-1">
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'vacuna', label: 'Vacunas' },
                { id: 'antipulgas', label: 'Antipulgas' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[36px] rounded-lg px-3.5 text-xs font-semibold transition whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center">
            <Syringe className="mx-auto h-8 w-8 text-slate-300" />
            <h3 className="mt-3 font-display text-base font-bold text-slate-900">
              Aún no hay registros en esta categoría
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Agrega las vacunas o antipulgas de {pet.name} para calcular automáticamente su próximo refuerzo.
            </p>
            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1E3A8A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#172554]"
            >
              <Plus className="h-4 w-4" />
              <span>Agregar primer registro</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredRecords.map((record) => {
              const evaluation = evaluateHealthStatus(record.nextDueDate);
              const calUrl = buildGoogleCalendarUrl(pet.name, pet.duiNumber, record);

              const badgeStyle =
                evaluation.status === 'al_dia'
                  ? 'bg-emerald-50 text-[#047857] border-emerald-200'
                  : evaluation.status === 'proximo'
                  ? 'bg-amber-50 text-[#B45309] border-amber-200'
                  : 'bg-red-50 text-[#B91C1C] border-red-200';

              const StatusIcon =
                evaluation.status === 'al_dia'
                  ? CheckCircle2
                  : evaluation.status === 'proximo'
                  ? Clock
                  : AlertCircle;

              return (
                <article
                  key={record.id}
                  className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500">
                          {record.category === 'vacuna' ? 'Vacuna' : 'Antipulgas / Desparasitante'} · {record.frequency}
                        </p>
                        <h3 className="mt-0.5 font-display text-base font-bold text-slate-900">
                          {record.name}
                        </h3>
                      </div>

                      <span
                        className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${badgeStyle}`}
                      >
                        <StatusIcon className="h-3.5 w-3.5 shrink-0" />
                        <span>{evaluation.label}</span>
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
                      <div>
                        <p className="text-slate-500">Última aplicación</p>
                        <p className="mt-0.5 font-mono font-semibold text-slate-800 tabular-nums">
                          {formatDateEs(record.appliedDate)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Próximo refuerzo</p>
                        <p className="mt-0.5 font-mono font-semibold text-[#1E3A8A] tabular-nums">
                          {formatDateEs(record.nextDueDate)}
                        </p>
                      </div>
                    </div>

                    {record.notes && (
                      <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">{record.notes}</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <a
                      href={calUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#1E3A8A] hover:bg-[#EFF6FF] transition whitespace-nowrap"
                    >
                      <CalendarPlus className="h-4 w-4" />
                      <span>Agendar en Google Calendar</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => handleDeleteRecord(record.id)}
                      aria-label={`Eliminar registro ${record.name}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Add Health Record Modal */}
      {isAddOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-health-title"
        >
          <div className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 id="add-health-title" className="font-display text-lg font-bold text-slate-900">
                Nuevo control de salud
              </h2>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                aria-label="Cerrar formulario de salud"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddRecord} className="p-5 space-y-4">
              {formError && (
                <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {formError}
                </div>
              )}

              {/* Category Toggle */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
                <button
                  type="button"
                  onClick={() => handleCategorySwitch('vacuna')}
                  className={`min-h-[40px] rounded-lg text-sm font-semibold transition ${
                    category === 'vacuna'
                      ? 'bg-white text-[#1E3A8A] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Vacuna
                </button>
                <button
                  type="button"
                  onClick={() => handleCategorySwitch('antipulgas')}
                  className={`min-h-[40px] rounded-lg text-sm font-semibold transition ${
                    category === 'antipulgas'
                      ? 'bg-white text-[#1E3A8A] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Antipulgas / Despar.
                </button>
              </div>

              <div>
                <label htmlFor="health-preset" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {category === 'vacuna' ? 'Nombre de la vacuna' : 'Producto / tratamiento'}
                </label>
                <select
                  id="health-preset"
                  value={recordName}
                  onChange={(e) => setRecordName(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none"
                >
                  {presets.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                  <option value="__otro__">Otro (escribir nombre)...</option>
                </select>
              </div>

              {recordName === '__otro__' && (
                <div>
                  <label htmlFor="health-custom-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nombre personalizado *
                  </label>
                  <input
                    id="health-custom-name"
                    type="text"
                    required
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Ej. Vacuna Leptospirosis"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="health-applied-date" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Fecha aplicada
                  </label>
                  <input
                    id="health-applied-date"
                    type="date"
                    required
                    value={appliedDate}
                    onChange={(e) => setAppliedDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm tabular-nums text-slate-900 focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="health-frequency" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Frecuencia de refuerzo
                  </label>
                  <select
                    id="health-frequency"
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as HealthFrequency)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none"
                  >
                    <option value="Mensual">Mensual</option>
                    <option value="Trimestral">Trimestral</option>
                    <option value="Anual">Anual</option>
                  </select>
                </div>
              </div>

              {previewNextDue && (
                <div className="rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] px-3.5 py-2.5 text-xs text-[#1E3A8A] flex items-center justify-between">
                  <span>Próximo refuerzo calculado</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatDateEs(previewNextDue)}
                  </span>
                </div>
              )}

              <div>
                <label htmlFor="health-record-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Notas / clínica veterinaria (opcional)
                </label>
                <input
                  id="health-record-notes"
                  type="text"
                  maxLength={100}
                  value={recordNotes}
                  onChange={(e) => setRecordNotes(e.target.value)}
                  placeholder="Ej. Clínica Vet Santa Tecla, lote 204"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-[#1E3A8A] px-5 text-sm font-semibold text-white hover:bg-[#172554]"
                >
                  Guardar registro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

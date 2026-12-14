import React, { useMemo, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { EL_SALVADOR_DEPARTMENTS } from '../data/elSalvador';
import { PetProfile, Sex, Species } from '../types/pet';
import { resizePetPhotoToJpeg } from '../utils/imageResize';
import {
  calculateAgeLabel,
  isValidSalvadorPhone,
  normalizeSalvadorPhone,
} from '../utils/petLogic';
import { PetAvatar } from './PetAvatar';

interface PetFormModalProps {
  pet: PetProfile;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: PetProfile) => void;
}

export const PetFormModal: React.FC<PetFormModalProps> = ({
  pet,
  isOpen,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(pet.name);
  const [species, setSpecies] = useState<Species>(pet.species);
  const [breed, setBreed] = useState(pet.breed);
  const [sex, setSex] = useState<Sex>(pet.sex);
  const [sterilized, setSterilized] = useState(pet.sterilized);
  const [birthDate, setBirthDate] = useState(pet.birthDate);
  const [colorMarkings, setColorMarkings] = useState(pet.colorMarkings);
  const [department, setDepartment] = useState(pet.department);
  const [municipality, setMunicipality] = useState(pet.municipality);
  const [ownerName, setOwnerName] = useState(pet.ownerName);
  const [ownerWhatsapp, setOwnerWhatsapp] = useState(pet.ownerWhatsapp);
  const [allergies, setAllergies] = useState(pet.allergies);
  const [medicalNotes, setMedicalNotes] = useState(pet.medicalNotes);
  const [duiFormat, setDuiFormat] = useState(pet.duiFormat);
  const [photoDataUrl, setPhotoDataUrl] = useState(pet.photoDataUrl);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const municipalities = useMemo(() => {
    const found = EL_SALVADOR_DEPARTMENTS.find((d) => d.name === department);
    return found ? found.municipalities : EL_SALVADOR_DEPARTMENTS[0].municipalities;
  }, [department]);

  if (!isOpen) return null;

  const handleDepartmentChange = (nextDept: string) => {
    setDepartment(nextDept);
    const found = EL_SALVADOR_DEPARTMENTS.find((d) => d.name === nextDept);
    if (found && !found.municipalities.includes(municipality)) {
      setMunicipality(found.municipalities[0]);
    }
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    try {
      const resized = await resizePetPhotoToJpeg(file, 400, 0.8);
      setPhotoDataUrl(resized);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Error al procesar la imagen.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError('Ingresa el nombre de tu mascota.');
      return;
    }
    if (!breed.trim()) {
      setFormError('Ingresa la raza o escribe "Criollo / Mestizo".');
      return;
    }
    if (!ownerName.trim()) {
      setFormError('Ingresa el nombre del responsable.');
      return;
    }
    if (!isValidSalvadorPhone(ownerWhatsapp)) {
      setFormError('Ingresa un número de WhatsApp válido de El Salvador (8 dígitos, ej. 78451290).');
      return;
    }

    onSave({
      ...pet,
      name: name.trim(),
      species,
      breed: breed.trim(),
      sex,
      sterilized,
      birthDate,
      colorMarkings: colorMarkings.trim(),
      department,
      municipality,
      ownerName: ownerName.trim(),
      ownerWhatsapp: normalizeSalvadorPhone(ownerWhatsapp),
      allergies: allergies.trim(),
      medicalNotes: medicalNotes.trim(),
      duiFormat,
      photoDataUrl,
      isDemo: false,
      updatedAt: new Date().toISOString(),
    });
    onClose();
  };

  const liveAge = calculateAgeLabel(birthDate);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pet-form-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 id="pet-form-title" className="font-display text-lg font-bold text-slate-900">
              Datos del DUI Digital
            </h2>
            <p className="text-xs text-slate-500">
              ID asignado: <span className="font-mono font-semibold text-[#1E3A8A]">{pet.duiNumber}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar formulario de DUI"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {formError && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-red-800"
            >
              {formError}
            </div>
          )}

          {/* Photo Picker */}
          <div className="flex items-center gap-4">
            <PetAvatar
              src={photoDataUrl}
              name={name || 'Mascota'}
              species={species}
              className="h-20 w-20 rounded-2xl border border-slate-200 shrink-0"
            />
            <div className="space-y-1.5">
              <label
                htmlFor="pet-photo-input"
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition"
              >
                <Camera className="h-4 w-4 text-[#1E3A8A]" />
                <span>Cambiar foto</span>
              </label>
              <input
                id="pet-photo-input"
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="sr-only"
              />
              <p className="text-xs text-slate-500">
                Se optimiza automáticamente a 400×400 px (JPEG) en tu dispositivo.
              </p>
              {photoError && <p className="text-xs font-medium text-red-600">{photoError}</p>}
            </div>
          </div>

          {/* DUI Modality Selector (Annual Validity) */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">Modalidad del DUI (Vigencia anual: 1 año)</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDuiFormat('digital')}
                className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  duiFormat === 'digital'
                    ? 'border-[#1E3A8A] bg-white text-[#1E3A8A] shadow-xs'
                    : 'border-slate-200 text-slate-600 hover:bg-white'
                }`}
              >
                DUI Digital (Interactivo)
              </button>
              <button
                type="button"
                onClick={() => setDuiFormat('impreso')}
                className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  duiFormat === 'impreso'
                    ? 'border-[#1E3A8A] bg-white text-[#1E3A8A] shadow-xs'
                    : 'border-slate-200 text-slate-600 hover:bg-white'
                }`}
              >
                DUI Impreso (Físico CR80)
              </button>
            </div>
          </div>

          {/* Identity Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pet-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nombre de la mascota *
              </label>
              <input
                id="pet-name"
                type="text"
                required
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Max, Luna, Toby"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/15"
              />
            </div>

            <div>
              <label htmlFor="pet-species" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Especie
              </label>
              <select
                id="pet-species"
                value={species}
                onChange={(e) => setSpecies(e.target.value as Species)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/15"
              >
                <option value="Perro">Perro</option>
                <option value="Gato">Gato</option>
                <option value="Otro">Otro</option>
              </select>
            </div>

            <div>
              <label htmlFor="pet-breed" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Raza *
              </label>
              <input
                id="pet-breed"
                type="text"
                required
                maxLength={45}
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                placeholder="Ej. Criollo Salvadoreño, Poodle"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/15"
              />
            </div>

            <div>
              <label htmlFor="pet-birthdate" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Fecha de nacimiento <span className="font-normal text-slate-500">({liveAge})</span>
              </label>
              <input
                id="pet-birthdate"
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 tabular-nums focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/15"
              />
            </div>

            <div>
              <label htmlFor="pet-sex" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Sexo
              </label>
              <select
                id="pet-sex"
                value={sex}
                onChange={(e) => setSex(e.target.value as Sex)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/15"
              >
                <option value="Macho">Macho</option>
                <option value="Hembra">Hembra</option>
              </select>
            </div>

            <div>
              <label htmlFor="pet-sterilized" className="block text-xs font-semibold text-slate-700 mb-1.5">
                ¿Esterilizado?
              </label>
              <select
                id="pet-sterilized"
                value={sterilized ? 'si' : 'no'}
                onChange={(e) => setSterilized(e.target.value === 'si')}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/15"
              >
                <option value="si">Sí</option>
                <option value="no">No</option>
              </select>
            </div>
          </div>

          {/* Color & Markings */}
          <div>
            <label htmlFor="pet-color" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Color y señas particulares
            </label>
            <input
              id="pet-color"
              type="text"
              maxLength={80}
              value={colorMarkings}
              onChange={(e) => setColorMarkings(e.target.value)}
              placeholder="Ej. Canelo con pecho blanco, lunar en la oreja izquierda"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/15"
            />
          </div>

          {/* El Salvador Location */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pet-dept" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Departamento (El Salvador)
              </label>
              <select
                id="pet-dept"
                value={department}
                onChange={(e) => handleDepartmentChange(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/15"
              >
                {EL_SALVADOR_DEPARTMENTS.map((dept) => (
                  <option key={dept.name} value={dept.name}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pet-muni" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Municipio / Distrito
              </label>
              <select
                id="pet-muni"
                value={municipality}
                onChange={(e) => setMunicipality(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/15"
              >
                {municipalities.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Owner & WhatsApp */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="owner-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nombre del dueño / responsable *
              </label>
              <input
                id="owner-name"
                type="text"
                required
                maxLength={50}
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Ej. Carlos Méndez"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/15"
              />
            </div>

            <div>
              <label htmlFor="owner-whatsapp" className="block text-xs font-semibold text-slate-700 mb-1.5">
                WhatsApp de emergencia (+503) *
              </label>
              <div className="flex items-center rounded-xl border border-slate-300 focus-within:border-[#1E3A8A] focus-within:ring-2 focus-within:ring-[#1E3A8A]/15 overflow-hidden">
                <span className="bg-slate-50 px-3 py-2.5 text-sm font-mono font-semibold text-slate-600 border-r border-slate-200 select-none">
                  +503
                </span>
                <input
                  id="owner-whatsapp"
                  type="tel"
                  required
                  inputMode="numeric"
                  maxLength={12}
                  value={ownerWhatsapp}
                  onChange={(e) => setOwnerWhatsapp(e.target.value)}
                  placeholder="7845-1290"
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Critical Allergies & Medical Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pet-allergies" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Alergias / condiciones críticas (visible en QR)
              </label>
              <textarea
                id="pet-allergies"
                rows={2}
                maxLength={120}
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder="Ej. Alérgico a penicilina, pollo procesado..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/15"
              />
            </div>

            <div>
              <label htmlFor="pet-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Notas médicas o comportamiento
              </label>
              <textarea
                id="pet-notes"
                rows={2}
                maxLength={120}
                value={medicalNotes}
                onChange={(e) => setMedicalNotes(e.target.value)}
                placeholder="Ej. Muy sociable, toma medicina diaria..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/15"
              />
            </div>
          </div>

          {/* Sticky Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-[#1E3A8A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#172554] transition"
            >
              Guardar DUI Digital
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

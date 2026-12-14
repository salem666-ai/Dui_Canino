import { PetProfile } from '../types/pet';
import {
  calculateAnnualExpiration,
  calculateNextDueDate,
  toIsoDateString,
} from './petLogic';

export const PETS_STORAGE_KEY = 'huellacare_sv_pets_v1';
export const ACTIVE_PET_STORAGE_KEY = 'huellacare_sv_active_pet_v1';

export const DEFAULT_MAX_PHOTO = '/src/assets/images/max_criollo_dog_1797211965884.jpg';
export const DEFAULT_MAX_DUI = 'HC-SV-2026-4821';

function shiftDays(base: Date, deltaDays: number): string {
  const shifted = new Date(
    Date.UTC(base.getFullYear(), base.getMonth(), base.getDate() + deltaDays)
  );
  return toIsoDateString(shifted, true);
}

/**
 * Instant onboarding seed pet ("Max", Perro Criollo, Lourdes/Colón, La Libertad)
 * with annual DUI validity (+1 year), an up-to-date Rabia vaccine, and NexGard due in 6 days.
 */
export function createDefaultMaxPet(referenceDate: Date = new Date()): PetProfile {
  const rabiaApplied = shiftDays(referenceDate, -95);
  const nexgardApplied = shiftDays(referenceDate, -24);
  const birthDate = shiftDays(referenceDate, -(365 * 2 + 125));
  const issuedAt = shiftDays(referenceDate, -45);
  const expiresAt = calculateAnnualExpiration(issuedAt);

  return {
    id: 'pet-max-demo',
    duiNumber: DEFAULT_MAX_DUI,
    name: 'Max',
    species: 'Perro',
    breed: 'Criollo Salvadoreño',
    sex: 'Macho',
    sterilized: true,
    birthDate,
    colorMarkings: 'Canelo con pecho blanco y línea blanca en el hocico',
    department: 'La Libertad',
    municipality: 'Colón / Lourdes',
    photoDataUrl: DEFAULT_MAX_PHOTO,
    ownerName: 'Carlos Méndez',
    ownerWhatsapp: '78451290',
    weightKg: 14.5,
    allergies: 'Sensible a pollo procesado y picadura de pulga',
    medicalNotes: 'Muy sociable y dócil. Usa collar rojo con placa.',
    isLost: false,
    lostMessage: 'Se extravió cerca del parque de Lourdes, Colón. Responde a su nombre.',
    duiFormat: 'digital',
    issuedAt,
    expiresAt,
    validityYears: 1,
    issuedByClinicId: '',
    issuedByClinicName: 'Registro Directo HuellaCare',
    healthRecords: [
      {
        id: 'hr-max-rabia',
        category: 'vacuna',
        name: 'Rabia',
        appliedDate: rabiaApplied,
        frequency: 'Anual',
        nextDueDate: calculateNextDueDate(rabiaApplied, 'Anual'),
        notes: 'Aplicada en Clínica Veterinaria Lourdes. Sin reacciones.',
      },
      {
        id: 'hr-max-nexgard',
        category: 'antipulgas',
        name: 'NexGard',
        appliedDate: nexgardApplied,
        frequency: 'Mensual',
        nextDueDate: calculateNextDueDate(nexgardApplied, 'Mensual'),
        notes: 'Tableta masticable 10–25 kg.',
      },
    ],
    isDemo: true,
    createdAt: referenceDate.toISOString(),
    updatedAt: referenceDate.toISOString(),
  };
}

function hydratePetDefaults(raw: Partial<PetProfile>): PetProfile {
  const todayIso = toIsoDateString(new Date(), false);
  const issuedAt = raw.issuedAt && /^\d{4}-\d{2}-\d{2}$/.test(raw.issuedAt) ? raw.issuedAt : todayIso;
  const expiresAt =
    raw.expiresAt && /^\d{4}-\d{2}-\d{2}$/.test(raw.expiresAt)
      ? raw.expiresAt
      : calculateAnnualExpiration(issuedAt);

  return {
    ...(raw as PetProfile),
    duiFormat: raw.duiFormat === 'impreso' ? 'impreso' : 'digital',
    issuedAt,
    expiresAt,
    validityYears: 1,
    issuedByClinicId: raw.issuedByClinicId ?? '',
    issuedByClinicName: raw.issuedByClinicName ?? 'Registro Directo HuellaCare',
  };
}

export function loadStoredPets(): PetProfile[] {
  try {
    const raw = window.localStorage.getItem(PETS_STORAGE_KEY);
    if (!raw) {
      const seed = [createDefaultMaxPet()];
      saveStoredPets(seed);
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seed = [createDefaultMaxPet()];
      saveStoredPets(seed);
      return seed;
    }
    return parsed.map((p) => hydratePetDefaults(p));
  } catch {
    return [createDefaultMaxPet()];
  }
}

export function saveStoredPets(pets: PetProfile[]): void {
  try {
    window.localStorage.setItem(PETS_STORAGE_KEY, JSON.stringify(pets));
  } catch {
    // Ignore storage quota exceptions gracefully
  }
}

export function loadActivePetId(pets: PetProfile[]): string {
  try {
    const saved = window.localStorage.getItem(ACTIVE_PET_STORAGE_KEY);
    if (saved && pets.some((p) => p.id === saved)) {
      return saved;
    }
  } catch {
    // Fallback below
  }
  return pets[0]?.id ?? '';
}

export function saveActivePetId(id: string): void {
  try {
    window.localStorage.setItem(ACTIVE_PET_STORAGE_KEY, id);
  } catch {
    // Ignore
  }
}

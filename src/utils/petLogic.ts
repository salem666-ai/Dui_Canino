import {
  DuiValidityStatus,
  HealthFrequency,
  HealthRecord,
  HealthStatus,
  PetProfile,
} from '../types/pet';
import { HUELLACARE_SUPPORT_WHATSAPP } from '../data/elSalvador';

export const SUPER_ADMIN_EMAIL = 'salem666@gmail.com';

/**
 * Generates an official-style HuellaCare Salvadoran Pet DUI ID.
 */
export function generateDuiNumber(year = 2026): string {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `HC-SV-${year}-${rand}`;
}

/**
 * Calculates exact 1-year annual expiration date from an ISO issuance date (YYYY-MM-DD).
 */
export function calculateAnnualExpiration(issuedDateStr: string): string {
  return calculateNextDueDate(issuedDateStr, 'Anual');
}

export interface DuiValidityEvaluation {
  status: DuiValidityStatus;
  daysRemaining: number;
  label: string;
  shortLabel: string;
}

/**
 * Evaluates annual DUI validity status:
 * - vigente (> 30 days remaining)
 * - por_vencer (0 to 30 days remaining)
 * - vencido (< 0 days remaining)
 */
export function evaluateDuiValidity(
  expiresAtStr: string,
  referenceDate: Date = new Date()
): DuiValidityEvaluation {
  const exp = parseIsoDateUtc(expiresAtStr);
  if (!exp) {
    return {
      status: 'vencido',
      daysRemaining: -1,
      label: 'Sin vigencia registrada',
      shortLabel: 'Sin vigencia',
    };
  }

  const todayUtc = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const daysRemaining = Math.round((exp.getTime() - todayUtc) / 86_400_000);

  if (daysRemaining < 0) {
    const overdue = Math.abs(daysRemaining);
    return {
      status: 'vencido',
      daysRemaining,
      label: overdue === 1 ? 'Vencido hace 1 día' : `Vencido hace ${overdue} días`,
      shortLabel: 'Vigencia vencida',
    };
  }

  if (daysRemaining === 0) {
    return {
      status: 'por_vencer',
      daysRemaining: 0,
      label: 'Vence hoy · Renovar',
      shortLabel: 'Vence hoy',
    };
  }

  if (daysRemaining <= 30) {
    return {
      status: 'por_vencer',
      daysRemaining,
      label: `Por vencer en ${daysRemaining} día${daysRemaining === 1 ? '' : 's'}`,
      shortLabel: `Vence en ${daysRemaining}d`,
    };
  }

  return {
    status: 'vigente',
    daysRemaining,
    label: `Vigente hasta ${formatDateEs(expiresAtStr)}`,
    shortLabel: 'Vigente (Anual)',
  };
}

/**
 * Builds WhatsApp request URL for physical PVC printed DUI card delivery.
 */
export function buildPrintOrderWhatsAppUrl(pet: PetProfile, deliveryLabel: string): string {
  const message = `Hola equipo HuellaCare, solicito la impresión física en tarjeta PVC del DUI de ${pet.name} (${pet.duiNumber}), vigencia anual hasta ${formatDateEs(
    pet.expiresAt
  )}. Modalidad: ${deliveryLabel}. Ubicación: ${pet.municipality}, ${pet.department}.`;
  return `https://wa.me/${HUELLACARE_SUPPORT_WHATSAPP}?text=${encodeURIComponent(message)}`;
}

/**
 * Normalizes a Salvadoran WhatsApp number to 8 local digits (without +503).
 */
export function normalizeSalvadorPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('503') && digits.length >= 11) {
    return digits.slice(3, 11);
  }
  return digits.slice(0, 8);
}

/**
 * Formats an 8-digit Salvadoran phone number for display: +503 7845-1290
 */
export function formatSalvadorPhone(digitsRaw: string): string {
  const d = normalizeSalvadorPhone(digitsRaw);
  if (d.length === 8) {
    return `+503 ${d.slice(0, 4)}-${d.slice(4)}`;
  }
  if (d.length > 0) {
    return `+503 ${d}`;
  }
  return '+503 ---- ----';
}

/**
 * Validates that a Salvadoran local phone number has 8 digits.
 */
export function isValidSalvadorPhone(raw: string): boolean {
  const d = normalizeSalvadorPhone(raw);
  return /^\d{8}$/.test(d);
}

/**
 * Parses a YYYY-MM-DD string into a UTC Date at midnight to avoid timezone shifts.
 */
export function parseIsoDateUtc(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

/**
 * Formats a Date into YYYY-MM-DD in local or UTC calendar terms.
 */
export function toIsoDateString(date: Date, useUtc = true): string {
  const y = useUtc ? date.getUTCFullYear() : date.getFullYear();
  const m = (useUtc ? date.getUTCMonth() : date.getMonth()) + 1;
  const d = useUtc ? date.getUTCDate() : date.getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/**
 * Formats YYYY-MM-DD into readable Spanish date: "14 mar 2026"
 */
export function formatDateEs(isoDate: string): string {
  const parsed = parseIsoDateUtc(isoDate);
  if (!parsed) return isoDate;
  const months = [
    'ene',
    'feb',
    'mar',
    'abr',
    'may',
    'jun',
    'jul',
    'ago',
    'sep',
    'oct',
    'nov',
    'dic',
  ];
  return `${parsed.getUTCDate()} ${months[parsed.getUTCMonth()]} ${parsed.getUTCFullYear()}`;
}

/**
 * Calculates human-readable age in Spanish from YYYY-MM-DD birth date.
 */
export function calculateAgeLabel(birthDateStr: string, referenceDate: Date = new Date()): string {
  const birth = parseIsoDateUtc(birthDateStr);
  if (!birth) return 'Edad no registrada';

  const refYear = referenceDate.getFullYear();
  const refMonth = referenceDate.getMonth();
  const refDay = referenceDate.getDate();

  let years = refYear - birth.getUTCFullYear();
  let months = refMonth - birth.getUTCMonth();
  if (refDay < birth.getUTCDate()) {
    months -= 1;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years < 0) return 'Recién nacido';
  if (years === 0 && months === 0) return 'Menos de 1 mes';
  if (years === 0) return months === 1 ? '1 mes' : `${months} meses`;
  if (months === 0) return years === 1 ? '1 año' : `${years} años`;
  const yLabel = years === 1 ? '1 año' : `${years} años`;
  const mLabel = months === 1 ? '1 mes' : `${months} meses`;
  return `${yLabel} y ${mLabel}`;
}

/**
 * Adds frequency months (Mensual = 1, Trimestral = 3, Anual = 12) to appliedDate (YYYY-MM-DD).
 */
export function calculateNextDueDate(appliedDateStr: string, frequency: HealthFrequency): string {
  const base = parseIsoDateUtc(appliedDateStr);
  if (!base) return appliedDateStr;

  const monthsToAdd = frequency === 'Mensual' ? 1 : frequency === 'Trimestral' ? 3 : 12;
  const targetYear = base.getUTCFullYear();
  const targetMonthIndex = base.getUTCMonth() + monthsToAdd;
  const targetDay = base.getUTCDate();

  // Clamp day to last day of target month (e.g., Jan 31 + 1 month -> Feb 28/29)
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, targetMonthIndex + 1, 0)).getUTCDate();
  const clampedDay = Math.min(targetDay, lastDayOfTargetMonth);
  const next = new Date(Date.UTC(targetYear, targetMonthIndex, clampedDay));
  return toIsoDateString(next, true);
}

export interface HealthEvaluation {
  status: HealthStatus;
  daysRemaining: number;
  label: string;
}

/**
 * Evaluates a nextDueDate against today and classifies as al_dia, proximo (<= 15 days), or vencido (< 0).
 */
export function evaluateHealthStatus(
  nextDueDateStr: string,
  referenceDate: Date = new Date()
): HealthEvaluation {
  const due = parseIsoDateUtc(nextDueDateStr);
  if (!due) {
    return { status: 'al_dia', daysRemaining: 999, label: 'Sin fecha' };
  }

  const todayUtc = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const diffMs = due.getTime() - todayUtc;
  const daysRemaining = Math.round(diffMs / 86_400_000);

  if (daysRemaining < 0) {
    const overdue = Math.abs(daysRemaining);
    return {
      status: 'vencido',
      daysRemaining,
      label: overdue === 1 ? 'Vencido hace 1 día' : `Vencido hace ${overdue} días`,
    };
  }

  if (daysRemaining === 0) {
    return { status: 'proximo', daysRemaining: 0, label: 'Toca hoy' };
  }

  if (daysRemaining <= 15) {
    return {
      status: 'proximo',
      daysRemaining,
      label: daysRemaining === 1 ? 'Próximo en 1 día' : `Próximo en ${daysRemaining} días`,
    };
  }

  return { status: 'al_dia', daysRemaining, label: 'Al día' };
}

/**
 * Builds a Google Calendar reminder link for a vaccine or antipulgas reinforcement.
 */
export function buildGoogleCalendarUrl(petName: string, duiNumber: string, record: HealthRecord): string {
  const due = parseIsoDateUtc(record.nextDueDate);
  const startStr = due
    ? `${due.getUTCFullYear()}${String(due.getUTCMonth() + 1).padStart(2, '0')}${String(
        due.getUTCDate()
      ).padStart(2, '0')}`
    : '';
  const endDate = due ? new Date(due.getTime() + 86_400_000) : null;
  const endStr = endDate
    ? `${endDate.getUTCFullYear()}${String(endDate.getUTCMonth() + 1).padStart(2, '0')}${String(
        endDate.getUTCDate()
      ).padStart(2, '0')}`
    : startStr;

  const categoryLabel = record.category === 'vacuna' ? 'Refuerzo de vacuna' : 'Aplicación de antipulgas';
  const title = `${categoryLabel}: ${record.name} — ${petName}`;
  const details = [
    `Recordatorio generado desde HuellaCare (DUI ${duiNumber}).`,
    `Mascota: ${petName}`,
    `Tratamiento: ${record.name} (${record.frequency})`,
    `Última aplicación: ${formatDateEs(record.appliedDate)}`,
    record.notes ? `Notas: ${record.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${startStr}/${endStr}`,
    details,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Builds the WhatsApp emergency contact URL (+503).
 */
export function buildWhatsAppEmergencyUrl(
  petName: string,
  duiNumber: string,
  phoneDigits: string,
  isLost: boolean
): string {
  const cleanDigits = normalizeSalvadorPhone(phoneDigits);
  const message = isLost
    ? `¡Hola! Escaneé el DUI de ${petName} (${duiNumber}) en HuellaCare y vi que tiene Alerta de Extravío activa. Estoy con tu mascota o la acabo de ver, ¿cómo coordinamos para que regrese a casa?`
    : `Hola, escaneé el DUI de ${petName} (${duiNumber}) en HuellaCare y quiero ponerme en contacto contigo.`;

  return `https://wa.me/503${cleanDigits}?text=${encodeURIComponent(message)}`;
}

/**
 * Builds direct Salvadoran phone call link.
 */
export function buildTelUrl(phoneDigits: string): string {
  const cleanDigits = normalizeSalvadorPhone(phoneDigits);
  return `tel:+503${cleanDigits}`;
}

/**
 * Builds WhatsApp activation link for the Freemium Plan Multi-Huella.
 */
export function buildMultiHuellaWhatsAppUrl(
  billing: 'mensual' | 'anual',
  currentPetName?: string
): string {
  const planText =
    billing === 'mensual' ? 'Plan Multi-Huella Mensual ($1.99/mes)' : 'Plan Multi-Huella Anual ($17.99/año)';
  const message = `Hola equipo HuellaCare, quiero activar el ${planText} para registrar a todas mis mascotas${
    currentPetName ? ` (ya tengo registrado a ${currentPetName})` : ''
  }.`;
  return `https://wa.me/${HUELLACARE_SUPPORT_WHATSAPP}?text=${encodeURIComponent(message)}`;
}

/**
 * Helper to compute summary counts for a pet's health records.
 */
export function summarizeHealthRecords(pet: PetProfile, referenceDate: Date = new Date()) {
  let alDia = 0;
  let proximo = 0;
  let vencido = 0;
  for (const record of pet.healthRecords) {
    const ev = evaluateHealthStatus(record.nextDueDate, referenceDate);
    if (ev.status === 'al_dia') alDia++;
    else if (ev.status === 'proximo') proximo++;
    else vencido++;
  }
  return { total: pet.healthRecords.length, alDia, proximo, vencido };
}

export interface CondolenceTemplate {
  id: string;
  title: string;
  buildText: (petName: string, ownerName: string) => string;
}

export const CONDOLENCE_TEMPLATES: CondolenceTemplate[] = [
  {
    id: 'calido',
    title: 'Mensaje cálido y cercano',
    buildText: (petName, ownerName) =>
      `Estimado/a ${ownerName}, lamentamos profundamente la partida de ${petName}. Su huella de amor, alegría y lealtad vivirá por siempre en sus corazones. Gracias por haberle brindado un hogar tan lleno de cariño.`,
  },
  {
    id: 'arcoiris',
    title: 'Puente del Arcoíris',
    buildText: (petName, ownerName) =>
      `Querida familia de ${petName} (${ownerName}), hoy una estrella más brilla en el cielo. Que el recuerdo de cada momento compartido con ${petName} les abrace y les dé paz en este momento tan difícil.`,
  },
  {
    id: 'veterinaria',
    title: 'Homenaje profesional veterinario',
    buildText: (petName, ownerName) =>
      `Apreciado/a ${ownerName}, enviamos nuestras más sinceras condolencias por el fallecimiento de ${petName}. Fue un honor acompañarle y cuidar de su salud. Les acompañamos con mucho respeto y cariño.`,
  },
];

export function buildDefaultCondolenceMessage(petName: string, ownerName: string): string {
  return CONDOLENCE_TEMPLATES[0].buildText(petName || 'tu mascota', ownerName || 'familia');
}

/**
 * Builds a compassionate WhatsApp message link with condolence words and the digital memorial card URL.
 */
export function buildCondolenceWhatsAppUrl(params: {
  ownerName: string;
  ownerWhatsapp: string;
  petName: string;
  duiNumber: string;
  condolenceMessage: string;
  cardUrl: string;
  senderName: string;
}): string {
  const cleanDigits = normalizeSalvadorPhone(params.ownerWhatsapp);
  const text = [
    `🕊️ *En memoria de ${params.petName}* (${params.duiNumber})`,
    '',
    params.condolenceMessage.trim(),
    '',
    `Con mucho cariño te compartimos esta tarjeta digital de condolencias en homenaje a ${params.petName}:`,
    params.cardUrl,
    '',
    `Con aprecio,`,
    params.senderName.trim() || 'Familia HuellaCare El Salvador',
  ].join('\n');

  return `https://wa.me/503${cleanDigits}?text=${encodeURIComponent(text)}`;
}

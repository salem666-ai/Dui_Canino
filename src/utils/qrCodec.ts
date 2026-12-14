import LZString from 'lz-string';
import {
  CondolenceCardPayload,
  DuiFormat,
  PetProfile,
  PublicPetData,
  Sex,
  Species,
} from '../types/pet';
import { calculateAnnualExpiration, normalizeSalvadorPhone, toIsoDateString } from './petLogic';

interface CompactPublicPayload {
  v: 2;
  id: string;
  n: string;
  sp: Species;
  b: string;
  sx: Sex;
  st: 0 | 1;
  bd: string;
  c: string;
  dp: string;
  mn: string;
  al: string;
  md: string;
  on: string;
  ow: string;
  ls: 0 | 1;
  lm?: string;
  df?: DuiFormat;
  ex?: string; // YYYY-MM-DD annual expiration
}

const VALID_SPECIES: Species[] = ['Perro', 'Gato', 'Otro'];
const VALID_SEX: Sex[] = ['Macho', 'Hembra'];
const VALID_FORMATS: DuiFormat[] = ['digital', 'impreso'];

/**
 * Compresses essential emergency pet fields (including annual expiration & format)
 * into a URL-safe LZ-String token so the QR code works on ANY smartphone.
 */
export function encodePetToQrParam(pet: PetProfile): string {
  const payload: CompactPublicPayload = {
    v: 2,
    id: pet.duiNumber.slice(0, 24),
    n: pet.name.trim().slice(0, 40),
    sp: pet.species,
    b: pet.breed.trim().slice(0, 45),
    sx: pet.sex,
    st: pet.sterilized ? 1 : 0,
    bd: pet.birthDate.slice(0, 10),
    c: pet.colorMarkings.trim().slice(0, 80),
    dp: pet.department.trim().slice(0, 40),
    mn: pet.municipality.trim().slice(0, 45),
    al: pet.allergies.trim().slice(0, 120),
    md: pet.medicalNotes.trim().slice(0, 120),
    on: pet.ownerName.trim().slice(0, 50),
    ow: normalizeSalvadorPhone(pet.ownerWhatsapp),
    ls: pet.isLost ? 1 : 0,
    df: pet.duiFormat,
    ex: pet.expiresAt.slice(0, 10),
    ...(pet.isLost && pet.lostMessage ? { lm: pet.lostMessage.trim().slice(0, 110) } : {}),
  };

  return LZString.compressToEncodedURIComponent(JSON.stringify(payload));
}

/**
 * Decodes and strictly validates the QR payload token from `#/p?d=...`.
 */
export function decodePetFromQrParam(encoded: string | null | undefined): PublicPetData | null {
  if (!encoded || typeof encoded !== 'string' || encoded.length > 4000) {
    return null;
  }

  try {
    const json = LZString.decompressFromEncodedURIComponent(encoded);
    if (!json) return null;
    const raw = JSON.parse(json) as Partial<CompactPublicPayload>;
    if (!raw || typeof raw !== 'object' || !raw.n || !raw.id || !raw.ow) {
      return null;
    }

    const species: Species = VALID_SPECIES.includes(raw.sp as Species)
      ? (raw.sp as Species)
      : 'Perro';
    const sex: Sex = VALID_SEX.includes(raw.sx as Sex) ? (raw.sx as Sex) : 'Macho';
    const duiFormat: DuiFormat = VALID_FORMATS.includes(raw.df as DuiFormat)
      ? (raw.df as DuiFormat)
      : 'digital';
    const fallbackExp = calculateAnnualExpiration(toIsoDateString(new Date(), false));

    return {
      duiNumber: String(raw.id),
      name: String(raw.n),
      species,
      breed: String(raw.b ?? 'Mestizo'),
      sex,
      sterilized: raw.st === 1,
      birthDate: String(raw.bd ?? ''),
      colorMarkings: String(raw.c ?? ''),
      department: String(raw.dp ?? 'San Salvador'),
      municipality: String(raw.mn ?? 'San Salvador'),
      allergies: String(raw.al ?? ''),
      medicalNotes: String(raw.md ?? ''),
      ownerName: String(raw.on ?? 'Responsable'),
      ownerWhatsapp: normalizeSalvadorPhone(String(raw.ow)),
      isLost: raw.ls === 1,
      lostMessage: raw.lm ? String(raw.lm) : undefined,
      duiFormat,
      expiresAt: raw.ex ? String(raw.ex) : fallbackExp,
    };
  } catch {
    return null;
  }
}

/**
 * Builds the full Cloudflare Pages–safe hash URL `#/p?d=...` for QR encoding & sharing.
 */
export function buildPublicProfileUrl(pet: PetProfile, origin: string, pathname = '/'): string {
  const cleanOrigin = origin.replace(/\/$/, '');
  const cleanPath = pathname.endsWith('/') ? pathname : `${pathname}/`;
  const token = encodePetToQrParam(pet);
  return `${cleanOrigin}${cleanPath}#/p?d=${token}`;
}

interface CompactCondolencePayload {
  v: 1;
  id: string;
  n: string;
  sp: Species;
  b: string;
  on: string;
  bd: string;
  dd: string;
  m: string;
  sn: string;
  ph?: string;
}

/**
 * Compresses a memorial condolence card payload into a URL-safe token for `#/condolencias?d=...`.
 */
export function encodeCondolenceCardParam(card: CondolenceCardPayload): string {
  const safePhoto =
    card.photoUrl && !card.photoUrl.startsWith('data:') && card.photoUrl.length <= 500
      ? card.photoUrl
      : undefined;

  const compact: CompactCondolencePayload = {
    v: 1,
    id: card.duiNumber.slice(0, 24),
    n: card.petName.trim().slice(0, 40),
    sp: card.species,
    b: card.breed.trim().slice(0, 45),
    on: card.ownerName.trim().slice(0, 60),
    bd: card.birthDate.slice(0, 10),
    dd: card.deceasedAt.slice(0, 10),
    m: card.message.trim().slice(0, 420),
    sn: card.senderName.trim().slice(0, 80),
    ...(safePhoto ? { ph: safePhoto } : {}),
  };

  return LZString.compressToEncodedURIComponent(JSON.stringify(compact));
}

/**
 * Decodes and validates a digital condolence card token from `#/condolencias?d=...`.
 */
export function decodeCondolenceCardParam(
  encoded: string | null | undefined
): CondolenceCardPayload | null {
  if (!encoded || typeof encoded !== 'string' || encoded.length > 5000) {
    return null;
  }

  try {
    const json = LZString.decompressFromEncodedURIComponent(encoded);
    if (!json) return null;
    const raw = JSON.parse(json) as Partial<CompactCondolencePayload>;
    if (!raw || typeof raw !== 'object' || !raw.n || !raw.id || !raw.m) {
      return null;
    }

    const species: Species = VALID_SPECIES.includes(raw.sp as Species)
      ? (raw.sp as Species)
      : 'Perro';

    return {
      duiNumber: String(raw.id),
      petName: String(raw.n),
      species,
      breed: String(raw.b ?? 'Compañero fiel'),
      ownerName: String(raw.on ?? 'Familia'),
      birthDate: String(raw.bd ?? ''),
      deceasedAt: String(raw.dd ?? ''),
      message: String(raw.m),
      senderName: String(raw.sn ?? 'Familia HuellaCare El Salvador'),
      photoUrl: raw.ph ? String(raw.ph) : undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Builds the Cloudflare Pages–safe shareable URL `#/condolencias?d=...` for WhatsApp condolence cards.
 */
export function buildCondolenceCardUrl(
  card: CondolenceCardPayload,
  origin: string,
  pathname = '/'
): string {
  const cleanOrigin = origin.replace(/\/$/, '');
  const cleanPath = pathname.endsWith('/') ? pathname : `${pathname}/`;
  const token = encodeCondolenceCardParam(card);
  return `${cleanOrigin}${cleanPath}#/condolencias?d=${token}`;
}

export type Species = 'Perro' | 'Gato' | 'Otro';
export type Sex = 'Macho' | 'Hembra';
export type HealthRecordCategory = 'vacuna' | 'antipulgas';
export type HealthFrequency = 'Mensual' | 'Trimestral' | 'Anual';
export type HealthStatus = 'al_dia' | 'proximo' | 'vencido';

export type DuiFormat = 'digital' | 'impreso';
export type DuiValidityStatus = 'vigente' | 'por_vencer' | 'vencido';

export type ClinicStatus = 'pendiente' | 'aprobada' | 'suspendida' | 'archivada';
export type PrintOrderStatus = 'pendiente' | 'en_impresion' | 'entregado' | 'archivado';
export type DeliveryType = 'retiro_veterinaria' | 'envio_domicilio';
export type DuiRecordStatus = 'activo' | 'archivado' | 'fallecido';

export interface HealthRecord {
  id: string;
  category: HealthRecordCategory;
  name: string;
  appliedDate: string; // YYYY-MM-DD
  frequency: HealthFrequency;
  nextDueDate: string; // YYYY-MM-DD
  notes?: string;
  recordedByClinicName?: string;
}

export interface PetProfile {
  id: string;
  duiNumber: string; // HC-SV-2026-XXXX
  name: string;
  species: Species;
  breed: string;
  sex: Sex;
  sterilized: boolean;
  birthDate: string; // YYYY-MM-DD
  colorMarkings: string;
  department: string;
  municipality: string;
  photoDataUrl: string;
  ownerName: string;
  ownerWhatsapp: string; // 8 digits without +503
  weightKg: number;
  allergies: string;
  medicalNotes: string;
  isLost: boolean;
  lostMessage?: string;
  duiFormat: DuiFormat; // 'digital' (interactivo, no imagen) | 'impreso' (físico / impresión directa)
  issuedAt: string; // YYYY-MM-DD
  expiresAt: string; // YYYY-MM-DD (vigencia anual: +1 año)
  validityYears: 1;
  issuedByClinicId?: string;
  issuedByClinicName?: string;
  recordStatus?: DuiRecordStatus;
  archiveReason?: string;
  archivedAt?: string;
  deceasedAt?: string;
  condolenceMessage?: string;
  condolenceSentAt?: string;
  healthRecords: HealthRecord[];
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicPetData {
  duiNumber: string;
  name: string;
  species: Species;
  breed: string;
  sex: Sex;
  sterilized: boolean;
  birthDate: string;
  colorMarkings: string;
  department: string;
  municipality: string;
  allergies: string;
  medicalNotes: string;
  ownerName: string;
  ownerWhatsapp: string;
  isLost: boolean;
  lostMessage?: string;
  duiFormat: DuiFormat;
  expiresAt: string;
}

export interface CondolenceCardPayload {
  duiNumber: string;
  petName: string;
  species: Species;
  breed: string;
  ownerName: string;
  birthDate: string;
  deceasedAt: string;
  message: string;
  senderName: string;
  photoUrl?: string;
}

export interface ClinicRecord {
  id: string;
  uid: string;
  email: string;
  clinicName: string;
  jvpmLicense: string;
  department: string;
  municipality: string;
  phone: string;
  status: ClinicStatus;
  archiveReason?: string;
  archivedAt?: string;
  claimedFromId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface FirestoreDuiRecord {
  id: string;
  duiNumber: string;
  ownerUid: string;
  ownerName: string;
  ownerEmail?: string;
  ownerWhatsapp: string;
  name: string;
  species: Species;
  breed: string;
  sex: Sex;
  sterilized: boolean;
  birthDate: string;
  colorMarkings: string;
  department: string;
  municipality: string;
  weightKg: number;
  allergies: string;
  medicalNotes: string;
  isLost: boolean;
  lostMessage?: string;
  duiFormat: DuiFormat;
  issuedAt: string;
  expiresAt: string;
  validityYears: 1;
  issuedByClinicId: string;
  issuedByClinicName: string;
  healthRecordsCount: number;
  recordStatus?: DuiRecordStatus;
  archiveReason?: string;
  archivedAt?: string;
  deceasedAt?: string;
  condolenceMessage?: string;
  condolenceSentAt?: string;
  photoUrl?: string;
}

export interface PrintOrderRecord {
  id: string;
  duiId: string;
  duiNumber: string;
  petName: string;
  ownerUid: string;
  ownerName: string;
  ownerWhatsapp: string;
  department: string;
  municipality: string;
  clinicId: string;
  deliveryType: DeliveryType;
  status: PrintOrderStatus;
  archiveReason?: string;
  notes?: string;
}

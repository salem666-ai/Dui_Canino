import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  ClinicRecord,
  ClinicStatus,
  DeliveryType,
  DuiFormat,
  FirestoreDuiRecord,
  HealthFrequency,
  HealthRecordCategory,
  PetProfile,
  PrintOrderRecord,
  PrintOrderStatus,
} from '../types/pet';
import {
  calculateAnnualExpiration,
  calculateNextDueDate,
  normalizeSalvadorPhone,
  toIsoDateString,
} from '../utils/petLogic';

function clamp(val: string | undefined, max: number, fallback = ''): string {
  return (val ?? fallback).trim().slice(0, max);
}

/**
 * Syncs an owner's local PetProfile to Firestore `/duiRecords/{duiNumber}` when signed in.
 */
export async function syncOwnerPetToFirestore(pet: PetProfile): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const docId = pet.duiNumber;
  const path = `duiRecords/${docId}`;
  const ref = doc(db, 'duiRecords', docId);

  try {
    const existingSnap = await getDoc(ref);
    const todayIso = toIsoDateString(new Date(), false);
    const issuedAt = /^\d{4}-\d{2}-\d{2}$/.test(pet.issuedAt) ? pet.issuedAt : todayIso;
    const expiresAt = /^\d{4}-\d{2}-\d{2}$/.test(pet.expiresAt)
      ? pet.expiresAt
      : calculateAnnualExpiration(issuedAt);

    const safePhotoUrl =
      pet.photoDataUrl &&
      !pet.photoDataUrl.startsWith('data:') &&
      pet.photoDataUrl.length <= 500
        ? pet.photoDataUrl
        : '';

    if (!existingSnap.exists()) {
      await setDoc(ref, {
        duiNumber: pet.duiNumber,
        ownerUid: user.uid,
        ownerName: clamp(pet.ownerName, 60, 'Responsable'),
        ownerEmail: clamp(user.email ?? '', 120),
        ownerWhatsapp: normalizeSalvadorPhone(pet.ownerWhatsapp) || '70000000',
        name: clamp(pet.name, 40, 'Mascota'),
        species: pet.species,
        breed: clamp(pet.breed, 45, 'Criollo'),
        sex: pet.sex,
        sterilized: Boolean(pet.sterilized),
        birthDate: /^\d{4}-\d{2}-\d{2}$/.test(pet.birthDate) ? pet.birthDate : todayIso,
        colorMarkings: clamp(pet.colorMarkings, 100),
        department: clamp(pet.department, 40, 'San Salvador'),
        municipality: clamp(pet.municipality, 45, 'San Salvador'),
        weightKg: Math.min(150, Math.max(0.1, Number(pet.weightKg) || 5)),
        allergies: clamp(pet.allergies, 160),
        medicalNotes: clamp(pet.medicalNotes, 160),
        isLost: Boolean(pet.isLost),
        lostMessage: clamp(pet.lostMessage, 140),
        duiFormat: pet.duiFormat === 'impreso' ? 'impreso' : 'digital',
        issuedAt,
        expiresAt,
        validityYears: 1,
        issuedByClinicId: '',
        issuedByClinicName: 'Registro Directo HuellaCare',
        healthRecordsCount: Math.min(200, pet.healthRecords.length),
        recordStatus: pet.recordStatus ?? 'activo',
        photoUrl: safePhotoUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (existingSnap.data().ownerUid === user.uid) {
      await updateDoc(ref, {
        ownerName: clamp(pet.ownerName, 60, 'Responsable'),
        ownerEmail: clamp(user.email ?? '', 120),
        ownerWhatsapp: normalizeSalvadorPhone(pet.ownerWhatsapp) || '70000000',
        name: clamp(pet.name, 40, 'Mascota'),
        species: pet.species,
        breed: clamp(pet.breed, 45, 'Criollo'),
        sex: pet.sex,
        sterilized: Boolean(pet.sterilized),
        birthDate: /^\d{4}-\d{2}-\d{2}$/.test(pet.birthDate) ? pet.birthDate : todayIso,
        colorMarkings: clamp(pet.colorMarkings, 100),
        department: clamp(pet.department, 40, 'San Salvador'),
        municipality: clamp(pet.municipality, 45, 'San Salvador'),
        weightKg: Math.min(150, Math.max(0.1, Number(pet.weightKg) || 5)),
        allergies: clamp(pet.allergies, 160),
        medicalNotes: clamp(pet.medicalNotes, 160),
        isLost: Boolean(pet.isLost),
        lostMessage: clamp(pet.lostMessage, 140),
        duiFormat: pet.duiFormat === 'impreso' ? 'impreso' : 'digital',
        issuedAt,
        expiresAt,
        healthRecordsCount: Math.min(200, pet.healthRecords.length),
        photoUrl: safePhotoUrl,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Clinic self-application (creates `/clinics/{uid}` with `status: 'pendiente'`).
 */
export async function submitClinicApplication(input: {
  clinicName: string;
  jvpmLicense: string;
  department: string;
  municipality: string;
  phone: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error('Debes iniciar sesión con Google.');
  const path = `clinics/${user.uid}`;
  try {
    await setDoc(doc(db, 'clinics', user.uid), {
      uid: user.uid,
      email: user.email.toLowerCase(),
      clinicName: clamp(input.clinicName, 80),
      jvpmLicense: clamp(input.jvpmLicense, 40),
      department: clamp(input.department, 40),
      municipality: clamp(input.municipality, 45),
      phone: normalizeSalvadorPhone(input.phone) || '70000000',
      status: 'pendiente' as ClinicStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Super Admin creates or pre-authorizes a veterinary clinic by email.
 */
export async function adminCreateClinic(input: {
  email: string;
  clinicName: string;
  jvpmLicense: string;
  department: string;
  municipality: string;
  phone: string;
  status: ClinicStatus;
}): Promise<void> {
  const clinicId = `vet_${Date.now()}`;
  const path = `clinics/${clinicId}`;
  try {
    await setDoc(doc(db, 'clinics', clinicId), {
      uid: '',
      email: clamp(input.email.toLowerCase(), 120),
      clinicName: clamp(input.clinicName, 80),
      jvpmLicense: clamp(input.jvpmLicense, 40),
      department: clamp(input.department, 40),
      municipality: clamp(input.municipality, 45),
      phone: normalizeSalvadorPhone(input.phone) || '70000000',
      status: input.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminUpdateClinicStatus(
  clinicId: string,
  status: ClinicStatus,
  archiveReason?: string
): Promise<void> {
  const path = `clinics/${clinicId}`;
  const todayIso = toIsoDateString(new Date(), false);
  try {
    const payload: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (status === 'archivada') {
      payload.archiveReason = clamp(
        archiveReason || 'No renovó membresía anual',
        160
      );
      payload.archivedAt = todayIso;
    } else {
      payload.archiveReason = '';
      payload.archivedAt = '';
    }
    await updateDoc(doc(db, 'clinics', clinicId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteClinic(clinicId: string): Promise<void> {
  const path = `clinics/${clinicId}`;
  try {
    await deleteDoc(doc(db, 'clinics', clinicId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listAllClinicsAdmin(): Promise<ClinicRecord[]> {
  const path = 'clinics';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ClinicRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAllDuisAdmin(): Promise<FirestoreDuiRecord[]> {
  const path = 'duiRecords';
  try {
    const q = query(collection(db, path), orderBy('updatedAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<FirestoreDuiRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listClinicDuis(clinicUid: string): Promise<FirestoreDuiRecord[]> {
  const path = 'duiRecords';
  try {
    const q = query(
      collection(db, path),
      where('issuedByClinicId', '==', clinicUid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<FirestoreDuiRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function lookupDuiByNumber(duiNumber: string): Promise<FirestoreDuiRecord | null> {
  const cleanId = duiNumber.trim().toUpperCase();
  if (!/^HC-SV-\d{4}-\d{4}$/.test(cleanId)) return null;
  const path = `duiRecords/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, 'duiRecords', cleanId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<FirestoreDuiRecord, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function clinicIssueDuiRecord(input: {
  duiNumber: string;
  name: string;
  species: 'Perro' | 'Gato' | 'Otro';
  breed: string;
  sex: 'Macho' | 'Hembra';
  sterilized: boolean;
  birthDate: string;
  colorMarkings: string;
  department: string;
  municipality: string;
  ownerName: string;
  ownerEmail?: string;
  ownerWhatsapp: string;
  weightKg: number;
  allergies: string;
  medicalNotes: string;
  duiFormat: DuiFormat;
  clinicId: string;
  clinicName: string;
}): Promise<FirestoreDuiRecord> {
  const path = `duiRecords/${input.duiNumber}`;
  const todayIso = toIsoDateString(new Date(), false);
  const expiresAt = calculateAnnualExpiration(todayIso);
  const recordData = {
    duiNumber: input.duiNumber,
    ownerUid: '',
    ownerName: clamp(input.ownerName, 60),
    ownerEmail: clamp(input.ownerEmail, 120),
    ownerWhatsapp: normalizeSalvadorPhone(input.ownerWhatsapp),
    name: clamp(input.name, 40),
    species: input.species,
    breed: clamp(input.breed, 45),
    sex: input.sex,
    sterilized: input.sterilized,
    birthDate: input.birthDate || todayIso,
    colorMarkings: clamp(input.colorMarkings, 100),
    department: clamp(input.department, 40),
    municipality: clamp(input.municipality, 45),
    weightKg: Math.min(150, Math.max(0.1, Number(input.weightKg) || 5)),
    allergies: clamp(input.allergies, 160),
    medicalNotes: clamp(input.medicalNotes, 160),
    isLost: false,
    lostMessage: '',
    duiFormat: input.duiFormat,
    issuedAt: todayIso,
    expiresAt,
    validityYears: 1 as const,
    issuedByClinicId: clamp(input.clinicId, 128),
    issuedByClinicName: clamp(input.clinicName, 80),
    healthRecordsCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'duiRecords', input.duiNumber), recordData);
    return {
      id: input.duiNumber,
      ...recordData,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function renewDuiAnnualFirestore(
  duiId: string,
  nextFormat?: DuiFormat
): Promise<{ issuedAt: string; expiresAt: string }> {
  const path = `duiRecords/${duiId}`;
  const issuedAt = toIsoDateString(new Date(), false);
  const expiresAt = calculateAnnualExpiration(issuedAt);
  try {
    const payload: Record<string, unknown> = {
      issuedAt,
      expiresAt,
      updatedAt: serverTimestamp(),
    };
    if (nextFormat) {
      payload.duiFormat = nextFormat;
    }
    await updateDoc(doc(db, 'duiRecords', duiId), payload);
    return { issuedAt, expiresAt };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addClinicalHealthLog(input: {
  duiId: string;
  currentCount: number;
  category: HealthRecordCategory;
  name: string;
  appliedDate: string;
  frequency: HealthFrequency;
  notes?: string;
  clinicName: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Debes iniciar sesión.');
  const logId = `log_${Date.now()}`;
  const path = `duiRecords/${input.duiId}/healthLogs/${logId}`;
  const nextDueDate = calculateNextDueDate(input.appliedDate, input.frequency);

  try {
    await setDoc(doc(db, 'duiRecords', input.duiId, 'healthLogs', logId), {
      category: input.category,
      name: clamp(input.name, 60),
      appliedDate: input.appliedDate,
      frequency: input.frequency,
      nextDueDate,
      notes: clamp(input.notes, 140),
      recordedByUid: user.uid,
      recordedByClinicName: clamp(input.clinicName, 80),
      createdAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'duiRecords', input.duiId), {
      healthRecordsCount: Math.min(200, input.currentCount + 1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createPrintOrder(input: {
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
  notes?: string;
}): Promise<PrintOrderRecord> {
  const orderId = `ord_${Date.now()}`;
  const path = `printOrders/${orderId}`;
  const payload = {
    duiId: input.duiId,
    duiNumber: input.duiNumber,
    petName: clamp(input.petName, 40),
    ownerUid: input.ownerUid,
    ownerName: clamp(input.ownerName, 60),
    ownerWhatsapp: normalizeSalvadorPhone(input.ownerWhatsapp),
    department: clamp(input.department, 40),
    municipality: clamp(input.municipality, 45),
    clinicId: input.clinicId,
    deliveryType: input.deliveryType,
    status: 'pendiente' as PrintOrderStatus,
    notes: clamp(input.notes, 160),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'printOrders', orderId), payload);
    return { id: orderId, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listPrintOrdersAdmin(): Promise<PrintOrderRecord[]> {
  const path = 'printOrders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<PrintOrderRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listClinicPrintOrders(clinicUid: string): Promise<PrintOrderRecord[]> {
  const path = 'printOrders';
  try {
    const q = query(
      collection(db, path),
      where('clinicId', '==', clinicUid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<PrintOrderRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updatePrintOrderStatus(
  orderId: string,
  status: PrintOrderStatus,
  archiveReason?: string
): Promise<void> {
  const path = `printOrders/${orderId}`;
  try {
    const payload: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (status === 'archivado') {
      payload.archiveReason = clamp(archiveReason || 'No renovó vigencia anual', 160);
    } else if (archiveReason !== undefined) {
      payload.archiveReason = clamp(archiveReason, 160);
    }
    await updateDoc(doc(db, 'printOrders', orderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePrintOrderFirestore(orderId: string): Promise<void> {
  const path = `printOrders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'printOrders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function archiveDuiRecordFirestore(
  duiId: string,
  archiveReason = 'No renovó vigencia anual'
): Promise<{ archivedAt: string; archiveReason: string }> {
  const path = `duiRecords/${duiId}`;
  const archivedAt = toIsoDateString(new Date(), false);
  const cleanReason = clamp(archiveReason, 160, 'No renovó vigencia anual');
  try {
    await updateDoc(doc(db, 'duiRecords', duiId), {
      recordStatus: 'archivado',
      archiveReason: cleanReason,
      archivedAt,
      isLost: false,
      updatedAt: serverTimestamp(),
    });
    return { archivedAt, archiveReason: cleanReason };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function restoreDuiRecordFirestore(duiId: string): Promise<void> {
  const path = `duiRecords/${duiId}`;
  try {
    await updateDoc(doc(db, 'duiRecords', duiId), {
      recordStatus: 'activo',
      archiveReason: '',
      archivedAt: '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDuiRecordFirestore(duiId: string): Promise<void> {
  const path = `duiRecords/${duiId}`;
  try {
    await deleteDoc(doc(db, 'duiRecords', duiId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function markDuiDeceasedFirestore(input: {
  duiId: string;
  deceasedAt: string;
  condolenceMessage: string;
  photoUrl?: string;
  markSentToday?: boolean;
}): Promise<{ deceasedAt: string; condolenceMessage: string; condolenceSentAt?: string }> {
  const path = `duiRecords/${input.duiId}`;
  const todayIso = toIsoDateString(new Date(), false);
  const deceasedAt = /^\d{4}-\d{2}-\d{2}$/.test(input.deceasedAt) ? input.deceasedAt : todayIso;
  const condolenceMessage = clamp(input.condolenceMessage, 420);
  const payload: Record<string, unknown> = {
    recordStatus: 'fallecido',
    isLost: false,
    deceasedAt,
    condolenceMessage,
    updatedAt: serverTimestamp(),
  };
  if (input.photoUrl && !input.photoUrl.startsWith('data:') && input.photoUrl.length <= 500) {
    payload.photoUrl = input.photoUrl;
  }
  if (input.markSentToday) {
    payload.condolenceSentAt = todayIso;
  }
  try {
    await updateDoc(doc(db, 'duiRecords', input.duiId), payload);
    return {
      deceasedAt,
      condolenceMessage,
      condolenceSentAt: input.markSentToday ? todayIso : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markCondolenceSentFirestore(duiId: string): Promise<string> {
  const path = `duiRecords/${duiId}`;
  const todayIso = toIsoDateString(new Date(), false);
  try {
    await updateDoc(doc(db, 'duiRecords', duiId), {
      condolenceSentAt: todayIso,
      updatedAt: serverTimestamp(),
    });
    return todayIso;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

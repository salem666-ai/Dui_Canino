import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCondolenceWhatsAppUrl,
  buildDefaultCondolenceMessage,
  buildGoogleCalendarUrl,
  buildWhatsAppEmergencyUrl,
  calculateAgeLabel,
  calculateAnnualExpiration,
  calculateNextDueDate,
  evaluateDuiValidity,
  evaluateHealthStatus,
  formatSalvadorPhone,
  isValidSalvadorPhone,
  normalizeSalvadorPhone,
  SUPER_ADMIN_EMAIL,
} from './petLogic';
import {
  buildCondolenceCardUrl,
  buildPublicProfileUrl,
  decodeCondolenceCardParam,
  decodePetFromQrParam,
  encodeCondolenceCardParam,
  encodePetToQrParam,
} from './qrCodec';
import { createDefaultMaxPet } from './storage';

test('normalizes and formats Salvadoran WhatsApp phone numbers', () => {
  assert.equal(normalizeSalvadorPhone('+503 7845-1290'), '78451290');
  assert.equal(normalizeSalvadorPhone('7845 1290'), '78451290');
  assert.equal(formatSalvadorPhone('78451290'), '+503 7845-1290');
  assert.equal(isValidSalvadorPhone('7845-1290'), true);
  assert.equal(isValidSalvadorPhone('7845'), false);
});

test('calculates human-readable Spanish pet age accurately', () => {
  const ref = new Date(2026, 11, 13); // Dec 13, 2026
  assert.equal(calculateAgeLabel('2024-08-10', ref), '2 años y 4 meses');
  assert.equal(calculateAgeLabel('2026-06-01', ref), '6 meses');
  assert.equal(calculateAgeLabel('2025-12-13', ref), '1 año');
});

test('calculates next reinforcement date across Mensual, Trimestral, and Anual including month-end clamping', () => {
  assert.equal(calculateNextDueDate('2026-01-31', 'Mensual'), '2026-02-28');
  assert.equal(calculateNextDueDate('2026-03-15', 'Trimestral'), '2026-06-15');
  assert.equal(calculateNextDueDate('2026-05-10', 'Anual'), '2027-05-10');
});

test('evaluates vaccine/antipulgas status as al_dia, proximo, or vencido', () => {
  const ref = new Date(2026, 11, 13); // 2026-12-13
  const upToDate = evaluateHealthStatus('2027-03-01', ref);
  assert.equal(upToDate.status, 'al_dia');
  assert.equal(upToDate.label, 'Al día');

  const soon = evaluateHealthStatus('2026-12-19', ref);
  assert.equal(soon.status, 'proximo');
  assert.equal(soon.daysRemaining, 6);
  assert.equal(soon.label, 'Próximo en 6 días');

  const overdue = evaluateHealthStatus('2026-12-10', ref);
  assert.equal(overdue.status, 'vencido');
  assert.equal(overdue.daysRemaining, -3);
  assert.equal(overdue.label, 'Vencido hace 3 días');
});

test('calculates and evaluates annual DUI validity (vigente, por_vencer, vencido)', () => {
  assert.equal(calculateAnnualExpiration('2026-12-13'), '2027-12-13');
  assert.equal(calculateAnnualExpiration('2024-02-29'), '2025-02-28');

  const ref = new Date(2026, 11, 13); // 2026-12-13
  const active = evaluateDuiValidity('2027-11-01', ref);
  assert.equal(active.status, 'vigente');
  assert.ok(active.daysRemaining > 30);

  const expiringSoon = evaluateDuiValidity('2027-01-05', ref);
  assert.equal(expiringSoon.status, 'por_vencer');
  assert.equal(expiringSoon.daysRemaining, 23);

  const expired = evaluateDuiValidity('2026-12-01', ref);
  assert.equal(expired.status, 'vencido');
  assert.equal(expired.daysRemaining, -12);

  assert.equal(SUPER_ADMIN_EMAIL, 'salem666@gmail.com');
});

test('encodes and decodes QR emergency payload via LZ-String cleanly with v2 format and annual expiration', () => {
  const ref = new Date(2026, 11, 13);
  const max = createDefaultMaxPet(ref);
  max.isLost = true;
  max.duiFormat = 'impreso';

  const token = encodePetToQrParam(max);
  assert.ok(token.length > 20 && token.length < 600, `Unexpected token length: ${token.length}`);

  const decoded = decodePetFromQrParam(token);
  assert.ok(decoded !== null);
  assert.equal(decoded.duiNumber, max.duiNumber);
  assert.equal(decoded.name, 'Max');
  assert.equal(decoded.municipality, 'Colón / Lourdes');
  assert.equal(decoded.ownerWhatsapp, '78451290');
  assert.equal(decoded.isLost, true);
  assert.equal(decoded.duiFormat, 'impreso');
  assert.equal(decoded.expiresAt, max.expiresAt);

  const url = buildPublicProfileUrl(max, 'https://huellacare.pages.dev', '/');
  assert.ok(url.startsWith('https://huellacare.pages.dev/#/p?d='));

  // Corrupted token returns null safely
  assert.equal(decodePetFromQrParam('%%%corrupted%%%'), null);
  assert.equal(decodePetFromQrParam(''), null);
});

test('builds WhatsApp emergency and Google Calendar reminder URLs', () => {
  const max = createDefaultMaxPet(new Date(2026, 11, 13));
  const waNormal = buildWhatsAppEmergencyUrl(max.name, max.duiNumber, max.ownerWhatsapp, false);
  assert.ok(waNormal.startsWith('https://wa.me/50378451290?text='));
  assert.ok(decodeURIComponent(waNormal).includes('Max'));

  const waLost = buildWhatsAppEmergencyUrl(max.name, max.duiNumber, max.ownerWhatsapp, true);
  assert.ok(decodeURIComponent(waLost).includes('Alerta de Extravío'));

  const calUrl = buildGoogleCalendarUrl(max.name, max.duiNumber, max.healthRecords[1]);
  assert.ok(calUrl.startsWith('https://calendar.google.com/calendar/render?'));
  assert.ok(calUrl.includes('NexGard'));
});

test('default seed pet Max has Rabia al_dia, NexGard proximo, and annual DUI validity', () => {
  const ref = new Date(2026, 11, 13);
  const max = createDefaultMaxPet(ref);
  const rabiaStatus = evaluateHealthStatus(max.healthRecords[0].nextDueDate, ref);
  const nexgardStatus = evaluateHealthStatus(max.healthRecords[1].nextDueDate, ref);
  const duiValidity = evaluateDuiValidity(max.expiresAt, ref);
  assert.equal(rabiaStatus.status, 'al_dia');
  assert.equal(nexgardStatus.status, 'proximo');
  assert.equal(max.duiFormat, 'digital');
  assert.equal(max.validityYears, 1);
  assert.equal(duiValidity.status, 'vigente');
});

test('encodes and decodes digital condolence card payload and builds WhatsApp condolence URL', () => {
  const message = buildDefaultCondolenceMessage('Max', 'Carlos Méndez');
  assert.ok(message.includes('Max'));
  assert.ok(message.includes('Carlos Méndez'));

  const payload = {
    duiNumber: 'HC-SV-2026-4821',
    petName: 'Max',
    species: 'Perro' as const,
    breed: 'Criollo Salvadoreño',
    ownerName: 'Carlos Méndez',
    birthDate: '2024-08-10',
    deceasedAt: '2026-12-13',
    message,
    senderName: 'Familia HuellaCare El Salvador',
    photoUrl: '/src/assets/images/max_criollo_dog_1797211965884.jpg',
  };

  const token = encodeCondolenceCardParam(payload);
  const decoded = decodeCondolenceCardParam(token);
  assert.ok(decoded !== null);
  assert.equal(decoded.duiNumber, 'HC-SV-2026-4821');
  assert.equal(decoded.petName, 'Max');
  assert.equal(decoded.deceasedAt, '2026-12-13');
  assert.equal(decoded.photoUrl, payload.photoUrl);

  // Data URLs are intentionally stripped from URL token to keep WhatsApp links short
  const dataUrlToken = encodeCondolenceCardParam({
    ...payload,
    photoUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
  });
  const decodedNoData = decodeCondolenceCardParam(dataUrlToken);
  assert.equal(decodedNoData?.photoUrl, undefined);

  const cardUrl = buildCondolenceCardUrl(payload, 'https://huellacare.pages.dev', '/');
  assert.ok(cardUrl.startsWith('https://huellacare.pages.dev/#/condolencias?d='));

  const waUrl = buildCondolenceWhatsAppUrl({
    ownerName: 'Carlos Méndez',
    ownerWhatsapp: '+503 7845-1290',
    petName: 'Max',
    duiNumber: 'HC-SV-2026-4821',
    condolenceMessage: message,
    cardUrl,
    senderName: 'Familia HuellaCare El Salvador',
  });
  assert.ok(waUrl.startsWith('https://wa.me/50378451290?text='));
  const decodedText = decodeURIComponent(waUrl);
  assert.ok(decodedText.includes('En memoria de Max'));
  assert.ok(decodedText.includes(cardUrl));
});

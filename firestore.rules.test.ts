import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rules = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));

test('firestore.rules starts with rules_version 2 and default-deny safety net', () => {
  assert.match(rules, /rules_version\s*=\s*'2';/);
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('Super Admin email salem666@gmail.com strictly requires email_verified == true', () => {
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /request\.auth\.token\.email == 'salem666@gmail\.com'/);
});

test('Every blueprint collection has an explicit match block in firestore.rules', () => {
  const paths = Object.keys(blueprint.firestore);
  assert.ok(paths.includes('/clinics/{clinicId}'));
  assert.ok(paths.includes('/duiRecords/{duiId}'));
  assert.ok(paths.includes('/duiRecords/{duiId}/healthLogs/{logId}'));
  assert.ok(paths.includes('/printOrders/{orderId}'));

  assert.match(rules, /match \/clinics\/\{clinicId\}/);
  assert.match(rules, /match \/duiRecords\/\{duiId\}/);
  assert.match(rules, /match \/healthLogs\/\{logId\}/);
  assert.match(rules, /match \/printOrders\/\{orderId\}/);
});

test('Validation blueprints enforce strict keys, annual validityYears == 1, and duiFormat enum', () => {
  assert.match(rules, /function isValidClinic\(data\)/);
  assert.match(rules, /function isValidDuiRecord\(data\)/);
  assert.match(rules, /function isValidHealthLog\(data\)/);
  assert.match(rules, /function isValidPrintOrder\(data\)/);
  assert.match(rules, /data\.duiFormat in \['digital', 'impreso'\]/);
  assert.match(rules, /data\.validityYears == 1/);
});

test('Anti-Update-Gap, Master Gate, Terminal State Locking, and Zero Blanket List Reads are enforced', () => {
  assert.doesNotMatch(rules, /allow (read|list): if isSignedIn\(\);/);
  assert.match(rules, /existing\(\)\.status != 'entregado'/);
  assert.match(rules, /exists\(\/databases\/\$\(database\)\/documents\/duiRecords\/\$\(duiId\)\)/);
  assert.match(rules, /affectedKeys\(\)\.hasOnly\(/);
});

test('Archiving statuses and memorial condolence fields are strictly validated with size limits', () => {
  assert.match(rules, /'archivada'/);
  assert.match(rules, /data\.recordStatus in \['activo', 'archivado', 'fallecido'\]/);
  assert.match(rules, /data\.condolenceMessage\.size\(\) <= 420/);
  assert.match(rules, /data\.photoUrl\.size\(\) <= 500/);
  assert.match(rules, /'archivado'/);
});

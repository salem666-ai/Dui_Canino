# HuellaCare Security Specification (Phase 0: Payload-First Security TDD)

## 1. Data Invariants
1. **Super Admin Identity**: Only a Firebase-authenticated user with `request.auth.token.email == 'salem666@gmail.com'` AND `request.auth.token.email_verified == true` has Super Administrator privileges across `/clinics`, `/duiRecords`, `/healthLogs`, and `/printOrders`.
2. **Clinic Self-Escalation Prevention**: A regular user submitting a veterinary clinic application at `/clinics/{uid}` MUST set `uid == request.auth.uid`, `email == request.auth.token.email`, and `status == 'pendiente'` (unless claiming a pre-approved invite whose `email` strictly matches `request.auth.token.email` and `status == 'aprobada'`). They can NEVER self-approve `status: 'aprobada'` from scratch.
3. **Annual Validity Enforcement**: Every `DuiRecord` MUST have `validityYears == 1`, `duiFormat in ['digital', 'impreso']`, and valid `YYYY-MM-DD` strings for `issuedAt` and `expiresAt`.
4. **Master Gate on Subcollections**: `/duiRecords/{duiId}/healthLogs/{logId}` MUST `get()` the parent `/duiRecords/{duiId}` document to enforce synchronous ownership/clinic/admin access.
5. **PII Isolation**: No blanket `allow read: if isSignedIn();` or `allow list: if isSignedIn();` on `/clinics`, `/duiRecords`, or `/printOrders`. Every `list` rule evaluates `resource.data` against `request.auth.uid`, `request.auth.token.email`, or `isSuperAdmin()`.
6. **Terminal State Lock**: Once a `/printOrders/{orderId}` reaches `status == 'entregado'`, only Super Admin may modify it.
7. **Strict Timestamps & Immutability**: `createdAt == request.time` on create; `createdAt` and `ownerUid` are immutable on update; `updatedAt == request.time` on update.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Unverified Admin Email Spoof**: Auth token has `email: "salem666@gmail.com"` with `email_verified: false` reading `/clinics`.
2. **Self-Approved Clinic**: Non-admin user creating `/clinics/{uid}` with `status: "aprobada"` and no matching pre-approved invite.
3. **Ghost Shadow Field on DUI**: Owner updating `/duiRecords/{duiId}` with an extra field `{ isVerifiedAdmin: true }`.
4. **Owner Hijacking on Create**: Non-admin user creating `/duiRecords/{duiId}` with `ownerUid: "victim-uid"`.
5. **Immutable Field Tampering**: Owner updating `/duiRecords/{duiId}` to change `createdAt` or `ownerUid`.
6. **Oversized ID Poisoning**: Creating `/duiRecords/{150-char-invalid-id!@#}` violating `isValidId()`.
7. **Blanket List Scraping**: Regular user running `getDocs(collection(db, 'duiRecords'))` without `where('ownerUid', '==', uid)`.
8. **Suspended Vet Issuance**: Suspended clinic (`status: "suspendida"`) trying to create a `DuiRecord` or `HealthLog`.
9. **Orphan HealthLog**: Creating `/duiRecords/nonexistent-dui/healthLogs/log1` when parent DUI does not exist.
10. **Terminal PrintOrder Mutation**: Owner or vet trying to change `status` on a `PrintOrder` that is already `"entregado"`.
11. **Client Timestamp Forgery**: Creating a `DuiRecord` with a backdated client timestamp instead of `serverTimestamp()`.
12. **Invalid Validity / Format Value Poisoning**: Updating `duiFormat: "pirata"` or `validityYears: 99` on `/duiRecords/{duiId}`.

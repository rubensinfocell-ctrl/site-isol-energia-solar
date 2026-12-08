# Security Specification — iSol Energia Solar (Firestore)

## 1. Data Invariants
1. **Default Deny**: All unmatched paths are explicitly denied (`allow read, write: if false`).
2. **Admin-Only Mutations**: Only verified administrators (`email_verified == true` AND either bootstrapped owner `rubens.infocell@gmail.com` or an existing `/admins/{uid}` document) may create, update, or delete `installations`, `videos`, or `notices`.
3. **Public Read Scope**: Public visitors can read only published `installations` (`isPublished == true`), published `videos` (`isPublished == true`), and active `notices` (`active == true`). Unpublished/inactive items remain restricted to verified admins.
4. **No Costly Lookups in `list`**: `allow list` rules evaluate `resource.data` fields and `isBootstrapAdmin()` directly without calling `get()` or `exists()`.
5. **Strict Schema & Immutability**: Every create/update validates required/allowed keys, data types, string bounds, numeric ranges, `createdBy == request.auth.uid`, immutable `createdBy`/`createdAt`, and server-enforced `request.time` timestamps.
6. **Admin Registry Isolation**: Only the verified bootstrap admin (`rubens.infocell@gmail.com`) may write to `/admins/{adminUid}`. Non-admins cannot list or read other admins.
7. **Append-Only Privacy-Safe Analytics (`/siteVisits`)**: Public visitors may create strictly validated `SiteVisit` records containing only coarse region, device category, referrer category, date/month keys, path, and `request.time` (zero PII). Updates are universally forbidden (`allow update: if false`), and reads/lists/deletes are strictly restricted to verified admins.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return `PERMISSION_DENIED`)
1. **Unauthenticated Create Installation**: Visitor attempts to add a fake installation to `/installations/fake-1` -> DENIED.
2. **Non-Admin Authenticated Create Video**: Signed-in Google user (not `rubens.infocell@gmail.com`, not in `/admins`) attempts to post a video -> DENIED.
3. **Unverified Admin Email Spoof**: Token has `email == 'rubens.infocell@gmail.com'` with `email_verified == false` -> DENIED.
4. **Shadow / Ghost Field Injection on Create**: Admin submits an installation with extra field `isVerified: true` -> DENIED by `hasOnly(...)`.
5. **Shadow / Ghost Field Injection on Update**: Admin updates a notice with unallowed key `priorityScore: 999` -> DENIED by `affectedKeys().hasOnly(...)`.
6. **Identity Spoofing (`createdBy` Mismatch)**: Admin attempts to create a notice with `createdBy: "someone-else-uid"` -> DENIED.
7. **Immutable Field Tampering**: Admin attempts to overwrite `createdAt` or `createdBy` during update -> DENIED.
8. **Client-Forged Timestamp**: Admin or visitor sends a custom `createdAt` timestamp not equal to `request.time` -> DENIED.
9. **ID Poisoning Attack**: Attacker attempts to create `/installations/` or `/siteVisits/` with a 200-char or invalid-character ID (`bad id/../../`) -> DENIED by `isValidId(...)`.
10. **String Oversize / Denial of Wallet**: Attacker sends a 5,000-character `regionLabel` on `/siteVisits/` (max 120) or `title` on a notice (max 140) -> DENIED.
11. **Value Poisoning & Public Scraping on `/siteVisits`**: Public visitor or non-admin tries to `list`/`get` `/siteVisits`, update an existing visit, or inject an invalid `dateKey` / `device` / extra PII field (`ipAddress`) -> DENIED.
12. **Privilege Escalation on `/admins`**: Regular signed-in user tries to write `/admins/{theirUid}` with `{ role: 'admin' }` -> DENIED.

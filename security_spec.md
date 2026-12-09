# Security Specification & Red Team Audit

## 1. Data Invariants
1. **Storefront Configuration (`/siteConfig/main`)**: Only the singleton `'main'` document may be read publicly (`get` only, `list` forbidden). Writes require a verified admin (`maliksaim2010786@gmail.com` with `email_verified == true` or an existing `/admins/{uid}` entry), strict key allowlisting (`hasAll` + `hasOnly`), bounded string/list lengths, safe media URLs (no `javascript:` or `data:image/svg+xml`), and server timestamp (`updatedAt == request.time`) + `updatedByUid == request.auth.uid`.
2. **Fleet Catalog (`/vehicles/{vehicleId}`)**: Publicly readable (`get`, `list`), writable/deletable solely by verified admins. Document `id` must match `^[a-zA-Z0-9_\-]+$` and match `vehicleId`, remain immutable on update, and enforce numeric/enum/size bounds.
3. **Admin Membership (`/admins/{adminId}`)**: Client writes disabled; reads restricted to verified self or bootstrapped admin.
4. **Connection Probe (`/test/connection`)**: Read-only single-document probe.

## 2. Dirty Dozen Adversarial Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated SiteConfig Write**: Unauthenticated client attempts `setDoc('/siteConfig/main', {...})` -> blocked by `isAdmin()`.
2. **Spoofed Email Unverified**: Auth token has `email == 'maliksaim2010786@gmail.com'` with `email_verified: false` -> blocked by `isVerifiedUser()`.
3. **Unauthorized Non-Admin User**: Verified non-admin Google user attempts `updateDoc('/siteConfig/main', { brandName: 'Hacked' })` -> blocked by `isAdmin()`.
4. **Privilege Escalation (`/admins/{uid}`)**: Verified user attempts `setDoc('/admins/' + uid, { role: 'admin' })` -> blocked (`allow create: if false`).
5. **Shadow / Ghost Field Injection**: Admin or attacker includes undeclared key `isSuperAdmin: true` in `siteConfig/main` or `vehicles/{id}` -> blocked by `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.
6. **ID Poisoning**: Creating `/vehicles/../../etc/passwd` or 300-char vehicle ID -> blocked by `isValidId(vehicleId)`.
7. **Immutable Vehicle ID Tampering**: Updating `/vehicles/veh-1` with `{ id: 'veh-2' }` -> blocked by `incoming().id == existing().id`.
8. **XSS / SVG Data URI Injection**: Setting `logoUrl: 'data:image/svg+xml;base64,...'` or `heroImage: 'javascript:alert(1)'` -> blocked by `isSafeMediaString`.
9. **Client Timestamp Forgery**: Setting `updatedAt` to a past/future Date instead of `serverTimestamp()` -> blocked by `data.updatedAt == request.time`.
10. **Oversized Array / String Exhaustion**: Sending 50 destinations or a 300KB `brandName` -> blocked by `.size()` bounds on all lists and strings.
11. **Collection Enumeration of `siteConfig`**: Running `getDocs(collection(db, 'siteConfig'))` -> blocked (`allow list: if false`).
12. **Other `siteConfig` Doc ID Creation**: Attempting `setDoc('/siteConfig/staging', {...})` -> blocked (`configId == 'main'`).

## 3. Red Team Conflict Report
- Identity Spoofing: Blocked (`email_verified == true` + `updatedByUid == request.auth.uid`).
- State Shortcutting / Shadow Updates: Blocked (`isValidSiteConfig` / `isValidVehicle` + `hasOnly`).
- Resource Poisoning: Blocked (`isValidId`, bounded `.size()` on every string and array).
- Result: **PASS** across all audited paths.

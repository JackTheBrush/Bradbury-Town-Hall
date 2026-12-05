# Firestore Security Specification (`Bradbury Town Hall`)

## Data Invariants
1. **Creator-Only Writes**: Only an authenticated user with verified email `jb0127854@gmail.com` (`request.auth.token.email == 'jb0127854@gmail.com' && request.auth.token.email_verified == true`) may create, update, or delete documents in `alerts`, `debates`, `newsPins`, or `siteConfig`.
2. **Public Read Without PII**: All public collections (`alerts`, `debates`, `newsPins`, `siteConfig`) contain strictly public creator content and links—zero visitor PII or email addresses are stored in public documents.
3. **Strict Schema & Bounds**: Every create and update enforces allowed keys (`hasAll` / `hasOnly`), string `.size()` bounds, bounded list sizes (`<= 12`), valid `https?://` link schemes, and server-verified `request.time` timestamps.

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated visitor attempts `create` on `/alerts/a1`.
2. Signed-in non-creator (`other@example.com`, `email_verified: true`) attempts `create` on `/alerts/a2`.
3. Spoofed creator (`jb0127854@gmail.com`, `email_verified: false`) attempts `create` on `/debates/d1`.
4. Creator attempts `create` on `/alerts/a3` with a shadow field (`isAdmin: true`).
5. Creator attempts `create` on `/alerts/a4` with `actionUrl: "javascript:alert(1)"`.
6. Creator attempts `create` on `/alerts/a5` with client-forged `createdAt` not equal to `request.time`.
7. Creator attempts `update` on `/alerts/a1` modifying immutable `createdAt`.
8. Creator attempts `create` on `/debates/invalid$id` with illegal path characters.
9. Creator attempts `create` on `/newsPins/p1` with `title` exceeding 180 chars.
10. Creator attempts `update` on `/siteConfig/main` with `timeline` array exceeding 12 entries.
11. Unauthenticated visitor attempts `delete` on `/debates/d1`.
12. Unauthenticated visitor attempts `write` to arbitrary `/users/u1` path (blocked by default-deny catch-all).

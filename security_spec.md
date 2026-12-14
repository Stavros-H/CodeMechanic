# Security Specification — CodeMechanic Firestore Rules

## 1. Data Invariants

1. **Profile Ownership & PII Isolation**:
   - A profile document at `/profiles/{userId}` can only be read, created, or updated by the verified authenticated user whose `request.auth.uid == userId`.
   - Email addresses and other PII are never stored in `/profiles/{userId}`.
   - `id` and `created_at` are immutable after creation; `created_at` and `updated_at` must equal `request.time`.
2. **Project Ownership & Integrity**:
   - A project document at `/projects/{projectId}` can only be created by a verified authenticated user with `author_id == request.auth.uid`, `id == projectId`, `is_template == false`, `play_count == 0`, `like_count == 0`, and server timestamps (`request.time`).
   - Only the project's `author_id` can update or delete `/projects/{projectId}`.
   - `author_id`, `id`, `is_template`, `play_count`, `like_count`, and `created_at` are immutable on client updates.
3. **Scoped Visibility & Query Enforcement**:
   - `/projects/{projectId}` can be fetched (`get`) or listed (`list`) only when `resource.data.is_published == true` OR (`request.auth != null && resource.data.author_id == request.auth.uid`).
   - `/profiles` listing (`list`) is denied completely.
4. **Path & Payload Hygiene**:
   - Every document ID path parameter must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
   - All string fields enforce strict length bounds and `keys().hasAll` / `keys().hasOnly` prevent shadow/ghost fields.

## 2. The "Dirty Dozen" Payloads

1. **Unauthenticated Create**: Create `/projects/proj-1` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Create `/projects/proj-1` with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Identity Spoofing on Create**: Create `/projects/proj-1` as `uid-a` with `author_id: "uid-b"` -> `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: Create `/projects/proj-1` with extra key `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Template Forgery**: Create `/projects/proj-1` with `is_template: true` -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: Create `/projects/proj-1` with `created_at` not equal to `request.time` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Create `/projects/invalid.id$123` (or > 128 chars) -> `PERMISSION_DENIED`.
8. **Cross-User Project Update**: Update `/projects/proj-a` owned by `uid-a` while signed in as `uid-b` -> `PERMISSION_DENIED`.
9. **Immutable Counter Tampering**: Update `/projects/proj-a` as owner changing `play_count` from `0` to `9999` -> `PERMISSION_DENIED`.
10. **Title Value Poisoning**: Update `/projects/proj-a` as owner with `title: ""` or `title` > 100 chars or `title: 123` -> `PERMISSION_DENIED`.
11. **Unauthorized Private Project Read/List**: `get` or `list` `/projects` with `is_published: false` owned by another user -> `PERMISSION_DENIED`.
12. **Profile List Scraping**: `list` `/profiles` as any signed-in user -> `PERMISSION_DENIED`.

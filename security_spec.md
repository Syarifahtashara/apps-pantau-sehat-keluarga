# Security Specification — Pantau Sehat Keluarga

## 1. Data Invariants
1. **Strict Account Isolation (PII & Medical Data)**: Every document under `/users/{userId}` (profile, family members, checkup logs, AI recommendations) is strictly readable and writable only by `request.auth.uid == userId` with verified email (`request.auth.token.email_verified == true`).
2. **Referential Integrity (Master Gate)**: A `HealthCheckup` or `HealthAdvice` document cannot exist without a valid parent `FamilyMember` document at `/users/{userId}/members/{memberId}`.
3. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` cannot be modified after creation. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
4. **Strict Key Allowlisting & Volumetric Bounds**: Every document enforces exact `keys().hasAll(...)` and `keys().hasOnly(...)` on create, and `affectedKeys().hasOnly(...)` on update, preventing ghost fields, oversized strings, or unbounded arrays.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-User Read**: User B attempts `get` or `list` on `/users/userA/members`.
2. **Cross-User Write**: User B attempts `create` on `/users/userA/checkups/c1`.
3. **Unverified Email Write**: User with `email_verified: false` attempts to create a `FamilyMember`.
4. **UID Spoofing**: User A attempts to create a `FamilyMember` with `ownerId: "userB"`.
5. **Orphaned Checkup**: User A attempts to create a `HealthCheckup` referencing a non-existent `memberId: "ghost_member"`.
6. **Ghost Field / Shadow Update**: User A sends `isAdmin: true` or `verified: true` in a `FamilyMember` create or update payload.
7. **ID Poisoning**: User A attempts to create `/users/userA/members/invalid$id!with*spaces` or a 500-char document ID.
8. **Immutable Field Mutation**: User A attempts to change `ownerId` or `createdAt` during an update on a `HealthCheckup`.
9. **Client Timestamp Forgery**: User A supplies a backdated `createdAt` instead of `serverTimestamp()` (`request.time`).
10. **Array Exhaustion**: User A sends 50 strings in `medicalHistory` (exceeding max 15).
11. **Out-of-Range Clinical Value**: User A sends `age: -5` or `systolic: 9999` or `weightKg: 0`.
12. **Blanket List Scraping**: Unauthenticated or cross-user query attempts `list` on `/users` or `/users/userA/checkups`.

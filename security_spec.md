# Security Specification — Nexus SMM Firestore Rules

## 1. Data Invariants
1. **Strict PII Ownership**: `/users/{userId}` contains user email and wallet details. Only the authenticated, verified owner (`request.auth.uid == userId`) can read or write their profile document. No blanket `list` on `/users`.
2. **Master Gate Subcollections**: Orders (`/users/{userId}/orders/{orderId}`), Deposits (`/users/{userId}/deposits/{depositId}`), and Support Tickets (`/users/{userId}/tickets/{ticketId}`) require the parent `/users/{userId}` document to exist and `request.auth.uid == userId`.
3. **Immutable Ownership & Timestamps**: `ownerId` / `uid` and `createdAt` can never be mutated after creation. All `createdAt` and `updatedAt` timestamps must strictly equal `request.time`.
4. **Terminal State Locking**: Once an order reaches `Completed` or `Canceled`, or a support ticket reaches `Resolved`, no further client mutations are allowed.
5. **Action-Based Updates & Strict Keys**: Every `create` verifies `keys().hasAll(...) && keys().hasOnly(...)`; every `update` runs `isValid[Entity](incoming())` first and constrains mutated fields via `affectedKeys().hasOnly(...)`.
6. **Boundary & Path Hardening**: Every single-document operation validates path IDs via `isValidId()`, and every string enforces explicit min/max `.size()` bounds matching `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Profile Read**: Read `/users/alice` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-User PII Read**: Authenticated `bob` attempts `get` on `/users/alice` -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create `/users/alice` -> `PERMISSION_DENIED`.
4. **UID Spoofing on Create**: User `alice` creates `/users/alice/orders/ord1` with `ownerId: "bob"` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: Create `/users/alice` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
6. **Path ID Poisoning**: Create `/users/alice/orders/../../evil` or 200-char ID -> `PERMISSION_DENIED`.
7. **Client Timestamp Forgery**: Create order with backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
8. **Immutable Field Tampering**: Update order to change `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
9. **Terminal State Violation**: Update a `Completed` order back to `Pending` -> `PERMISSION_DENIED`.
10. **Value Poisoning on Whitelisted Key**: Update order `status` to a 500-char string or boolean -> `PERMISSION_DENIED`.
11. **Oversized String DoW**: Create ticket with 5,000-char `message` (> 2000 maxLength) -> `PERMISSION_DENIED`.
12. **Orphaned Subcollection Write**: Create `/users/alice/orders/ord1` when `/users/alice` does not exist -> `PERMISSION_DENIED`.

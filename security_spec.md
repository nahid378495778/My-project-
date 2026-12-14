# Security Specification & Hardened Rules Audit

## 1. Data Invariants
1. **Strict Ownership**: Every `/books/{bookId}` document belongs to a single verified Firebase Auth user (`ownerId == request.auth.uid`).
2. **Master Gate Relational Integrity**: Subcollections (`/chapters/{chapterId}`, `/citations/{citationId}`, `/glossary/{termId}`) cannot exist without a valid parent `/books/{bookId}` document owned by `request.auth.uid`, enforced via `get()`.
3. **Immutable Lineage**: `ownerId`, `bookId`, and `createdAt` can never be reassigned after document creation.
4. **Temporal Integrity**: All `createdAt` and `updatedAt` fields must equal `request.time`.
5. **Bounded Payloads**: Every string, array, and document ID is bounded to prevent resource exhaustion and shadow-field injection.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Create**: Creating a book with `request.auth == null`.
2. **Identity Spoofing**: Creating a book with `ownerId: "victim-uid"` while signed in as `"attacker-uid"`.
3. **Unverified Email Write**: Writing a book when `request.auth.token.email_verified == false`.
4. **Ghost / Shadow Field Injection**: Creating a book with an extra undeclared property `isAdmin: true`.
5. **Path ID Poisoning**: Creating a book at `/books/invalid$id*with*bad*chars` or >128 chars.
6. **Client Timestamp Forgery**: Creating a book with a backdated `createdAt` timestamp not equal to `request.time`.
7. **Orphaned Subcollection Write**: Creating a chapter under `/books/nonexistent-book/chapters/ch1`.
8. **Cross-Tenant Subcollection Hijack**: Creating a chapter under a victim's `/books/{victimBookId}/chapters/ch1`.
9. **Immutable Owner Reassignment**: Updating an existing book to change `ownerId` to another user.
10. **Array Type Poisoning**: Updating a chapter's `learningObjectives` with a numeric array `[123]` or >12 items.
11. **Oversized String Exhaustion**: Updating a chapter `content` field exceeding `350000` characters or citation `title` exceeding `400` characters.
12. **Unauthorized List Scraping**: Listing `/books` without `where('ownerId', '==', request.auth.uid)` or reading another author's book.

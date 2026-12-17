// Domain-owned collaborator interface (03_ARCHITECTURE.md Decision 5.7.2) —
// lets the Business layer open one atomic Prisma transaction spanning
// multiple Repository calls (05_CODING_STANDARDS.md Ch.20.3 — "a use case
// that writes to more than one table must wrap those writes in a single
// Prisma `$transaction`") without importing the Prisma client itself
// (Ch.9.5 — only a module's `repository/` folder may do that). Mirrors
// Inventory's and Accounting's own `ITransactionRunner` exactly (same
// per-module-copy convention as every other Domain-owned interface in this
// codebase — no cross-module shared interface).
//
// Price List (Ch.46) is this module's first use case needing this: a price
// change ends the existing effective Price List Line and adds its
// replacement (§46.5, PRC-007) — two writes that must land together or not
// at all.
//
// Accepted limitation (Chapter 46 prerequisite decision A): `ISalesRepository`'s
// read methods do not accept `tx`, so validation reads such as PRC-001's
// overlap check run outside the write transaction — a small concurrent-write
// race is accepted rather than redesigning the repository or adding locking.
//
// The `tx` handle passed to the callback is intentionally `unknown` — the
// same value `ISalesRepository`'s own `RepositoryTransaction` type already
// accepts (both are structurally `unknown`), so it can be passed to
// `ISalesRepository` methods without this interface depending on it.
export interface ITransactionRunner {
  run<T>(fn: (tx: unknown) => Promise<T>): Promise<T>;
}

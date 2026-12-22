// Domain-owned collaborator interface (03_ARCHITECTURE.md Decision 5.7.2) —
// lets Business-layer logic ask "what time is it" without depending on the
// system clock directly (the `deps.clock.now()` pattern,
// 05_CODING_STANDARDS.md Ch.2.11). Kept trivial so tests can supply a fixed
// instant. Mirrors Accounting's own `IClock` exactly — a per-module copy,
// not imported from there, since cross-module imports are restricted to a
// module's published contract (04_FOLDER_STRUCTURE.md §19.3/Ch.6.7).
//
// Used to derive the Company-local current date for Price List PRC-007
// (ADR-005 §6, business/get-company-current-date.service.ts).
export interface IClock {
  now(): Date;
}

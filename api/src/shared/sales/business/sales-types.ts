// Re-exports Domain-owned enums through the Business layer's public
// surface, same seam as sales-errors.ts. 04_FOLDER_STRUCTURE.md §19.3 /
// 05_CODING_STANDARDS.md Ch.9.3: `presentation/` may import `business/`
// only, never `domain/` directly — a Presentation-layer Zod schema that
// needs to validate against this enum's exact values (e.g. `z.nativeEnum(...)`)
// imports it from here, mirroring Inventory's own `inventory-types.ts` exactly.
export { CustomerStatus } from "../domain/enums/customer-status.enum";
export { QuotationStatus } from "../domain/enums/quotation-status.enum";
export { SalesOrderStatus } from "../domain/enums/sales-order-status.enum";
export { DeliveryStatus } from "../domain/enums/delivery-status.enum";
export { InvoiceStatus } from "../domain/enums/invoice-status.enum";
export { CreditNoteStatus } from "../domain/enums/credit-note-status.enum";
export { CreditNoteReason } from "../domain/enums/credit-note-reason.enum";
export { SalesReturnStatus } from "../domain/enums/sales-return-status.enum";
export { PaymentMethod } from "../domain/enums/payment-method.enum";

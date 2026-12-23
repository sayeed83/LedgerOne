/** Preferred communication channel for a CRM Customer (00_BUSINESS_RULES.md Ch.74.3, ADR-035). */
export enum CrmCommunicationPreference {
  Email = "EMAIL",
  Phone = "PHONE",
  InPerson = "IN_PERSON",
  WhatsApp = "WHATSAPP",
  Other = "OTHER",
}

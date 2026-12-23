-- AlterTable (Ch.70 Input Tax Credit, ADR-031)
ALTER TABLE `purchase_invoices`
    ADD COLUMN `itc_eligibility` ENUM('ELIGIBLE', 'PARTIAL', 'INELIGIBLE') NOT NULL DEFAULT 'ELIGIBLE',
    ADD COLUMN `itc_eligible_percent` DECIMAL(7, 4) NOT NULL DEFAULT 100.0000,
    ADD COLUMN `creditable_tax_amount` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    ADD COLUMN `tax_invoice_document_ref` VARCHAR(100) NULL,
    ADD COLUMN `is_tax_document_compliant` BOOLEAN NOT NULL DEFAULT true;

-- Backfill existing rows (default ELIGIBLE = 100% creditable)
UPDATE `purchase_invoices` SET `creditable_tax_amount` = `tax_amount` WHERE `itc_eligibility` = 'ELIGIBLE';

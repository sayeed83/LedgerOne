-- AlterTable
ALTER TABLE `purchase_invoices` ADD COLUMN `is_reverse_charge` BOOLEAN NOT NULL DEFAULT false;

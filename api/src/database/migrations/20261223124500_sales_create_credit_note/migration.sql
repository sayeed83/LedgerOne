-- AlterTable
ALTER TABLE `invoices` ADD COLUMN `credited_amount` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000;

-- CreateTable
CREATE TABLE `credit_notes` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `customer_id` BIGINT UNSIGNED NOT NULL,
    `invoice_id` BIGINT UNSIGNED NOT NULL,
    `sales_return_uuid` CHAR(36) NULL,
    `credit_note_number` VARCHAR(50) NOT NULL,
    `currency_uuid` CHAR(36) NOT NULL,
    `posting_date` DATETIME(3) NOT NULL,
    `reason` ENUM('SALES_RETURN', 'PRICE_CORRECTION', 'GOODWILL') NOT NULL,
    `subtotal_amount` DECIMAL(20, 4) NOT NULL,
    `tax_amount` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `total_amount` DECIMAL(20, 4) NOT NULL,
    `status` ENUM('DRAFT', 'POSTED', 'APPLIED') NOT NULL DEFAULT 'DRAFT',
    `journal_entry_uuid` CHAR(36) NULL,
    `applied_at` DATETIME(3) NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `credit_notes_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_credit_notes_tenant_company_number`(`tenant_id`, `company_uuid`, `credit_note_number`),
    INDEX `idx_credit_notes_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_credit_notes_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    INDEX `idx_credit_notes_invoice_id`(`invoice_id`),
    INDEX `idx_credit_notes_customer_id`(`customer_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `credit_note_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `credit_note_id` BIGINT UNSIGNED NOT NULL,
    `invoice_line_id` BIGINT UNSIGNED NULL,
    `product_uuid` CHAR(36) NOT NULL,
    `quantity` DECIMAL(18, 6) NOT NULL,
    `unit_price` DECIMAL(20, 4) NOT NULL,
    `line_subtotal` DECIMAL(20, 4) NOT NULL,
    `tax_rate` DECIMAL(9, 4) NOT NULL DEFAULT 0.0000,
    `tax_amount` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `line_total` DECIMAL(20, 4) NOT NULL,
    `description` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `credit_note_lines_uuid_key`(`uuid`),
    INDEX `idx_credit_note_lines_credit_note_id`(`credit_note_id`),
    INDEX `idx_credit_note_lines_invoice_line_id`(`invoice_line_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `credit_notes` ADD CONSTRAINT `credit_notes_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `credit_notes` ADD CONSTRAINT `credit_notes_invoice_id_fkey` FOREIGN KEY (`invoice_id`) REFERENCES `invoices`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `credit_note_lines` ADD CONSTRAINT `credit_note_lines_credit_note_id_fkey` FOREIGN KEY (`credit_note_id`) REFERENCES `credit_notes`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `credit_note_lines` ADD CONSTRAINT `credit_note_lines_invoice_line_id_fkey` FOREIGN KEY (`invoice_line_id`) REFERENCES `invoice_lines`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

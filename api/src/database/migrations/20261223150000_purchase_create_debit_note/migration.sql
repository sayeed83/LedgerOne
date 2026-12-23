-- CreateTable
CREATE TABLE `debit_notes` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `vendor_id` BIGINT UNSIGNED NOT NULL,
    `purchase_invoice_id` BIGINT UNSIGNED NOT NULL,
    `purchase_return_uuid` CHAR(36) NULL,
    `debit_note_number` VARCHAR(50) NOT NULL,
    `currency_uuid` CHAR(36) NOT NULL,
    `posting_date` DATETIME(3) NOT NULL,
    `reason` ENUM('PURCHASE_RETURN', 'PRICE_CORRECTION', 'SHORTAGE_CLAIM') NOT NULL,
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

    UNIQUE INDEX `debit_notes_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_debit_notes_tenant_company_number`(`tenant_id`, `company_uuid`, `debit_note_number`),
    INDEX `idx_debit_notes_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_debit_notes_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    INDEX `idx_debit_notes_purchase_invoice_id`(`purchase_invoice_id`),
    INDEX `idx_debit_notes_vendor_id`(`vendor_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `debit_note_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `debit_note_id` BIGINT UNSIGNED NOT NULL,
    `purchase_invoice_line_id` BIGINT UNSIGNED NULL,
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

    UNIQUE INDEX `debit_note_lines_uuid_key`(`uuid`),
    INDEX `idx_debit_note_lines_debit_note_id`(`debit_note_id`),
    INDEX `idx_debit_note_lines_purchase_invoice_line_id`(`purchase_invoice_line_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `debit_notes` ADD CONSTRAINT `debit_notes_vendor_id_fkey` FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `debit_notes` ADD CONSTRAINT `debit_notes_purchase_invoice_id_fkey` FOREIGN KEY (`purchase_invoice_id`) REFERENCES `purchase_invoices`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `debit_note_lines` ADD CONSTRAINT `debit_note_lines_debit_note_id_fkey` FOREIGN KEY (`debit_note_id`) REFERENCES `debit_notes`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `debit_note_lines` ADD CONSTRAINT `debit_note_lines_purchase_invoice_line_id_fkey` FOREIGN KEY (`purchase_invoice_line_id`) REFERENCES `purchase_invoice_lines`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

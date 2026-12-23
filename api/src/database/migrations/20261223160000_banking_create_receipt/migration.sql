-- CreateTable
CREATE TABLE `receipts` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `bank_account_id` BIGINT UNSIGNED NOT NULL,
    `receipt_number` VARCHAR(50) NOT NULL,
    `receipt_date` DATETIME(3) NOT NULL,
    `currency_uuid` CHAR(36) NOT NULL,
    `source_type` ENUM('CUSTOMER', 'OTHER') NOT NULL,
    `customer_uuid` CHAR(36) NULL,
    `counter_account_uuid` CHAR(36) NOT NULL,
    `collection_uuid` CHAR(36) NULL,
    `payment_method` ENUM('CASH', 'BANK_TRANSFER', 'CHEQUE', 'CARD', 'OTHER') NOT NULL,
    `amount` DECIMAL(20, 4) NOT NULL,
    `reference_number` VARCHAR(100) NULL,
    `notes` TEXT NULL,
    `status` ENUM('DRAFT', 'POSTED') NOT NULL DEFAULT 'DRAFT',
    `journal_entry_uuid` CHAR(36) NULL,
    `posted_at` DATETIME(3) NULL,
    `reconciled_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `receipts_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_receipts_tenant_company_number`(`tenant_id`, `company_uuid`, `receipt_number`),
    INDEX `idx_receipts_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_receipts_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    INDEX `idx_receipts_bank_account_id`(`bank_account_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `receipt_allocations` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `receipt_id` BIGINT UNSIGNED NOT NULL,
    `invoice_uuid` CHAR(36) NOT NULL,
    `allocated_amount` DECIMAL(20, 4) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `receipt_allocations_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_receipt_allocations_receipt_invoice`(`receipt_id`, `invoice_uuid`),
    INDEX `idx_receipt_allocations_receipt_id`(`receipt_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `receipts` ADD CONSTRAINT `receipts_bank_account_id_fkey` FOREIGN KEY (`bank_account_id`) REFERENCES `bank_accounts`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `receipt_allocations` ADD CONSTRAINT `receipt_allocations_receipt_id_fkey` FOREIGN KEY (`receipt_id`) REFERENCES `receipts`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- CreateTable
CREATE TABLE `collections` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `customer_id` BIGINT UNSIGNED NOT NULL,
    `collection_number` VARCHAR(50) NOT NULL,
    `currency_uuid` CHAR(36) NOT NULL,
    `collection_date` DATETIME(3) NOT NULL,
    `payment_method` ENUM('CASH', 'BANK_TRANSFER', 'CHEQUE', 'CARD', 'OTHER') NOT NULL,
    `total_amount` DECIMAL(20, 4) NOT NULL,
    `allocated_amount` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `unallocated_amount` DECIMAL(20, 4) NOT NULL,
    `reference_number` VARCHAR(100) NULL,
    `receipt_voucher_uuid` CHAR(36) NULL,
    `journal_entry_uuid` CHAR(36) NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `collections_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_collections_tenant_company_number`(`tenant_id`, `company_uuid`, `collection_number`),
    INDEX `idx_collections_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_collections_customer_id`(`customer_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `collection_allocations` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `collection_id` BIGINT UNSIGNED NOT NULL,
    `invoice_id` BIGINT UNSIGNED NOT NULL,
    `allocated_amount` DECIMAL(20, 4) NOT NULL,
    `allocated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `collection_allocations_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_collection_allocations_collection_invoice`(`collection_id`, `invoice_id`),
    INDEX `idx_collection_allocations_collection_id`(`collection_id`),
    INDEX `idx_collection_allocations_invoice_id`(`invoice_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `collections` ADD CONSTRAINT `collections_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `collection_allocations` ADD CONSTRAINT `collection_allocations_collection_id_fkey` FOREIGN KEY (`collection_id`) REFERENCES `collections`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `collection_allocations` ADD CONSTRAINT `collection_allocations_invoice_id_fkey` FOREIGN KEY (`invoice_id`) REFERENCES `invoices`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

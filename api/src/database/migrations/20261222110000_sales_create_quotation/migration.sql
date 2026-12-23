-- CreateTable
CREATE TABLE `quotations` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `customer_id` BIGINT UNSIGNED NOT NULL,
    `quotation_number` VARCHAR(50) NOT NULL,
    `currency_uuid` CHAR(36) NOT NULL,
    `quotation_date` DATETIME(3) NOT NULL,
    `valid_until` DATETIME(3) NOT NULL,
    `status` ENUM('DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CONVERTED') NOT NULL DEFAULT 'DRAFT',
    `revision_number` INTEGER NOT NULL DEFAULT 1,
    `previous_quotation_id` BIGINT UNSIGNED NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `quotations_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_quotations_tenant_company_number`(`tenant_id`, `company_uuid`, `quotation_number`),
    INDEX `idx_quotations_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_quotations_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    INDEX `idx_quotations_customer_id`(`customer_id`),
    INDEX `idx_quotations_previous_id`(`previous_quotation_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `quotation_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `quotation_id` BIGINT UNSIGNED NOT NULL,
    `product_uuid` CHAR(36) NOT NULL,
    `price_list_uuid` CHAR(36) NULL,
    `quantity` DECIMAL(18, 6) NOT NULL,
    `unit_price` DECIMAL(20, 4) NOT NULL,
    `is_manual_price` BOOLEAN NOT NULL DEFAULT false,
    `description` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `quotation_lines_uuid_key`(`uuid`),
    INDEX `idx_quotation_lines_quotation_id`(`quotation_id`),
    INDEX `idx_quotation_lines_tenant_quotation`(`tenant_id`, `quotation_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `quotations` ADD CONSTRAINT `quotations_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `quotations` ADD CONSTRAINT `quotations_previous_quotation_id_fkey` FOREIGN KEY (`previous_quotation_id`) REFERENCES `quotations`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `quotation_lines` ADD CONSTRAINT `quotation_lines_quotation_id_fkey` FOREIGN KEY (`quotation_id`) REFERENCES `quotations`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AlterTable
ALTER TABLE `customers` ADD COLUMN `price_list_id` BIGINT UNSIGNED NULL;

-- CreateTable
CREATE TABLE `price_lists` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `currency_uuid` CHAR(36) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `price_lists_uuid_key`(`uuid`),
    INDEX `idx_price_lists_tenant_company`(`tenant_id`, `company_uuid`),
    UNIQUE INDEX `uq_price_lists_company_name_deleted_at`(`company_uuid`, `name`, `deleted_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `price_list_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `price_list_id` BIGINT UNSIGNED NOT NULL,
    `product_uuid` CHAR(36) NOT NULL,
    `price` DECIMAL(20, 4) NOT NULL,
    `minimum_quantity` DECIMAL(18, 6) NOT NULL,
    `effective_start_date` DATETIME(3) NOT NULL,
    `effective_end_date` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `price_list_lines_uuid_key`(`uuid`),
    INDEX `idx_price_list_lines_price_list_id`(`price_list_id`),
    INDEX `idx_price_list_lines_tenant_list_product_start`(`tenant_id`, `price_list_id`, `product_uuid`, `effective_start_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `idx_customers_price_list_id` ON `customers`(`price_list_id`);

-- AddForeignKey
ALTER TABLE `customers` ADD CONSTRAINT `customers_price_list_id_fkey` FOREIGN KEY (`price_list_id`) REFERENCES `price_lists`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `price_list_lines` ADD CONSTRAINT `price_list_lines_price_list_id_fkey` FOREIGN KEY (`price_list_id`) REFERENCES `price_lists`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- CreateTable
CREATE TABLE `purchase_orders` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `vendor_id` BIGINT UNSIGNED NOT NULL,
    `purchase_request_id` BIGINT UNSIGNED NULL,
    `order_number` VARCHAR(50) NOT NULL,
    `currency_uuid` CHAR(36) NOT NULL,
    `order_date` DATETIME(3) NOT NULL,
    `expected_delivery_date` DATETIME(3) NOT NULL,
    `status` ENUM('DRAFT', 'CONFIRMED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'INVOICED', 'CLOSED', 'CANCELLED') NOT NULL DEFAULT 'DRAFT',
    `confirmed_at` DATETIME(3) NULL,
    `confirmed_by_user_uuid` CHAR(36) NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `purchase_orders_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_purchase_orders_purchase_request_id`(`purchase_request_id`),
    UNIQUE INDEX `uq_purchase_orders_tenant_company_number`(`tenant_id`, `company_uuid`, `order_number`),
    INDEX `idx_purchase_orders_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_purchase_orders_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    INDEX `idx_purchase_orders_vendor_id`(`vendor_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `purchase_order_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `purchase_order_id` BIGINT UNSIGNED NOT NULL,
    `product_uuid` CHAR(36) NOT NULL,
    `warehouse_uuid` CHAR(36) NOT NULL,
    `quantity_ordered` DECIMAL(18, 6) NOT NULL,
    `quantity_received` DECIMAL(18, 6) NOT NULL DEFAULT 0.000000,
    `quantity_invoiced` DECIMAL(18, 6) NOT NULL DEFAULT 0.000000,
    `unit_price` DECIMAL(20, 4) NOT NULL,
    `description` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `purchase_order_lines_uuid_key`(`uuid`),
    INDEX `idx_purchase_order_lines_purchase_order_id`(`purchase_order_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `purchase_orders` ADD CONSTRAINT `purchase_orders_vendor_id_fkey` FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `purchase_orders` ADD CONSTRAINT `purchase_orders_purchase_request_id_fkey` FOREIGN KEY (`purchase_request_id`) REFERENCES `purchase_requests`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `purchase_order_lines` ADD CONSTRAINT `purchase_order_lines_purchase_order_id_fkey` FOREIGN KEY (`purchase_order_id`) REFERENCES `purchase_orders`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

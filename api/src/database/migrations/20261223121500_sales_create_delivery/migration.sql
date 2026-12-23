-- CreateTable
CREATE TABLE `deliveries` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `sales_order_id` BIGINT UNSIGNED NOT NULL,
    `delivery_number` VARCHAR(50) NOT NULL,
    `delivery_date` DATETIME(3) NOT NULL,
    `status` ENUM('PREPARED', 'DISPATCHED', 'DELIVERED') NOT NULL DEFAULT 'PREPARED',
    `shipping_address` VARCHAR(500) NULL,
    `carrier_name` VARCHAR(120) NULL,
    `tracking_number` VARCHAR(120) NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `deliveries_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_deliveries_tenant_company_number`(`tenant_id`, `company_uuid`, `delivery_number`),
    INDEX `idx_deliveries_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_deliveries_sales_order_id`(`sales_order_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `delivery_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `delivery_id` BIGINT UNSIGNED NOT NULL,
    `sales_order_line_id` BIGINT UNSIGNED NOT NULL,
    `product_uuid` CHAR(36) NOT NULL,
    `warehouse_uuid` CHAR(36) NOT NULL,
    `quantity` DECIMAL(18, 6) NOT NULL,
    `stock_movement_uuid` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `delivery_lines_uuid_key`(`uuid`),
    INDEX `idx_delivery_lines_delivery_id`(`delivery_id`),
    INDEX `idx_delivery_lines_sales_order_line_id`(`sales_order_line_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `deliveries` ADD CONSTRAINT `deliveries_sales_order_id_fkey` FOREIGN KEY (`sales_order_id`) REFERENCES `sales_orders`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `delivery_lines` ADD CONSTRAINT `delivery_lines_delivery_id_fkey` FOREIGN KEY (`delivery_id`) REFERENCES `deliveries`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `delivery_lines` ADD CONSTRAINT `delivery_lines_sales_order_line_id_fkey` FOREIGN KEY (`sales_order_line_id`) REFERENCES `sales_order_lines`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

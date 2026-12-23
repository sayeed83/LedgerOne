-- CreateTable
CREATE TABLE `goods_receipts` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `purchase_order_id` BIGINT UNSIGNED NOT NULL,
    `receipt_number` VARCHAR(50) NOT NULL,
    `receipt_date` DATETIME(3) NOT NULL,
    `status` ENUM('RECEIVED', 'INSPECTED', 'ACCEPTED', 'REJECTED') NOT NULL DEFAULT 'RECEIVED',
    `inspected_at` DATETIME(3) NULL,
    `accepted_at` DATETIME(3) NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `goods_receipts_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_goods_receipts_tenant_company_number`(`tenant_id`, `company_uuid`, `receipt_number`),
    INDEX `idx_goods_receipts_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_goods_receipts_purchase_order_id`(`purchase_order_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `goods_receipt_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `goods_receipt_id` BIGINT UNSIGNED NOT NULL,
    `purchase_order_line_id` BIGINT UNSIGNED NOT NULL,
    `product_uuid` CHAR(36) NOT NULL,
    `warehouse_uuid` CHAR(36) NOT NULL,
    `quantity_received` DECIMAL(18, 6) NOT NULL,
    `quantity_accepted` DECIMAL(18, 6) NOT NULL DEFAULT 0.000000,
    `quantity_rejected` DECIMAL(18, 6) NOT NULL DEFAULT 0.000000,
    `unit_cost` DECIMAL(20, 4) NOT NULL,
    `batch_number` VARCHAR(100) NULL,
    `stock_movement_uuid` CHAR(36) NULL,
    `inspection_notes` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `goods_receipt_lines_uuid_key`(`uuid`),
    INDEX `idx_goods_receipt_lines_receipt_id`(`goods_receipt_id`),
    INDEX `idx_goods_receipt_lines_po_line_id`(`purchase_order_line_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `goods_receipts` ADD CONSTRAINT `goods_receipts_purchase_order_id_fkey` FOREIGN KEY (`purchase_order_id`) REFERENCES `purchase_orders`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `goods_receipt_lines` ADD CONSTRAINT `goods_receipt_lines_goods_receipt_id_fkey` FOREIGN KEY (`goods_receipt_id`) REFERENCES `goods_receipts`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `goods_receipt_lines` ADD CONSTRAINT `goods_receipt_lines_purchase_order_line_id_fkey` FOREIGN KEY (`purchase_order_line_id`) REFERENCES `purchase_order_lines`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

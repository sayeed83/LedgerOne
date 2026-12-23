-- CreateTable
CREATE TABLE `purchase_returns` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `vendor_id` BIGINT UNSIGNED NOT NULL,
    `goods_receipt_id` BIGINT UNSIGNED NOT NULL,
    `purchase_invoice_id` BIGINT UNSIGNED NULL,
    `return_number` VARCHAR(50) NOT NULL,
    `return_date` DATETIME(3) NOT NULL,
    `status` ENUM('INITIATED', 'SHIPPED', 'COMPLETED') NOT NULL DEFAULT 'INITIATED',
    `reason` ENUM('DEFECT', 'OVER_SHIPMENT', 'QUALITY_FAILURE') NOT NULL,
    `debit_note_uuid` CHAR(36) NULL,
    `shipped_at` DATETIME(3) NULL,
    `completed_at` DATETIME(3) NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `purchase_returns_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_purchase_returns_tenant_company_number`(`tenant_id`, `company_uuid`, `return_number`),
    INDEX `idx_purchase_returns_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_purchase_returns_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    INDEX `idx_purchase_returns_goods_receipt_id`(`goods_receipt_id`),
    INDEX `idx_purchase_returns_purchase_invoice_id`(`purchase_invoice_id`),
    INDEX `idx_purchase_returns_vendor_id`(`vendor_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `purchase_return_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `purchase_return_id` BIGINT UNSIGNED NOT NULL,
    `goods_receipt_line_id` BIGINT UNSIGNED NOT NULL,
    `product_uuid` CHAR(36) NOT NULL,
    `warehouse_uuid` CHAR(36) NOT NULL,
    `quantity_returned` DECIMAL(18, 6) NOT NULL,
    `unit_cost` DECIMAL(20, 4) NOT NULL,
    `stock_movement_uuid` CHAR(36) NULL,
    `line_notes` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `purchase_return_lines_uuid_key`(`uuid`),
    INDEX `idx_purchase_return_lines_purchase_return_id`(`purchase_return_id`),
    INDEX `idx_purchase_return_lines_goods_receipt_line_id`(`goods_receipt_line_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `purchase_returns` ADD CONSTRAINT `purchase_returns_vendor_id_fkey` FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `purchase_returns` ADD CONSTRAINT `purchase_returns_goods_receipt_id_fkey` FOREIGN KEY (`goods_receipt_id`) REFERENCES `goods_receipts`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `purchase_returns` ADD CONSTRAINT `purchase_returns_purchase_invoice_id_fkey` FOREIGN KEY (`purchase_invoice_id`) REFERENCES `purchase_invoices`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `purchase_return_lines` ADD CONSTRAINT `purchase_return_lines_purchase_return_id_fkey` FOREIGN KEY (`purchase_return_id`) REFERENCES `purchase_returns`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `purchase_return_lines` ADD CONSTRAINT `purchase_return_lines_goods_receipt_line_id_fkey` FOREIGN KEY (`goods_receipt_line_id`) REFERENCES `goods_receipt_lines`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- CreateTable
CREATE TABLE `purchase_invoices` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `vendor_id` BIGINT UNSIGNED NOT NULL,
    `purchase_order_id` BIGINT UNSIGNED NOT NULL,
    `goods_receipt_id` BIGINT UNSIGNED NULL,
    `invoice_number` VARCHAR(50) NOT NULL,
    `currency_uuid` CHAR(36) NOT NULL,
    `posting_date` DATETIME(3) NOT NULL,
    `due_date` DATETIME(3) NOT NULL,
    `subtotal_amount` DECIMAL(20, 4) NOT NULL,
    `tax_amount` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `total_amount` DECIMAL(20, 4) NOT NULL,
    `paid_amount` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `debited_amount` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `status` ENUM('DRAFT', 'MATCHED', 'DISCREPANCY', 'POSTED', 'PARTIALLY_PAID', 'PAID') NOT NULL DEFAULT 'DRAFT',
    `discrepancy_notes` TEXT NULL,
    `journal_entry_uuid` CHAR(36) NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `purchase_invoices_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_purchase_invoices_tenant_company_number`(`tenant_id`, `company_uuid`, `invoice_number`),
    INDEX `idx_purchase_invoices_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_purchase_invoices_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    INDEX `idx_purchase_invoices_po_id`(`purchase_order_id`),
    INDEX `idx_purchase_invoices_vendor_id`(`vendor_id`),
    INDEX `idx_purchase_invoices_grn_id`(`goods_receipt_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `purchase_invoice_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `purchase_invoice_id` BIGINT UNSIGNED NOT NULL,
    `purchase_order_line_id` BIGINT UNSIGNED NOT NULL,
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

    UNIQUE INDEX `purchase_invoice_lines_uuid_key`(`uuid`),
    INDEX `idx_purchase_invoice_lines_invoice_id`(`purchase_invoice_id`),
    INDEX `idx_purchase_invoice_lines_po_line_id`(`purchase_order_line_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `purchase_invoices` ADD CONSTRAINT `purchase_invoices_vendor_id_fkey` FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `purchase_invoices` ADD CONSTRAINT `purchase_invoices_purchase_order_id_fkey` FOREIGN KEY (`purchase_order_id`) REFERENCES `purchase_orders`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `purchase_invoices` ADD CONSTRAINT `purchase_invoices_goods_receipt_id_fkey` FOREIGN KEY (`goods_receipt_id`) REFERENCES `goods_receipts`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `purchase_invoice_lines` ADD CONSTRAINT `purchase_invoice_lines_purchase_invoice_id_fkey` FOREIGN KEY (`purchase_invoice_id`) REFERENCES `purchase_invoices`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `purchase_invoice_lines` ADD CONSTRAINT `purchase_invoice_lines_purchase_order_line_id_fkey` FOREIGN KEY (`purchase_order_line_id`) REFERENCES `purchase_order_lines`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

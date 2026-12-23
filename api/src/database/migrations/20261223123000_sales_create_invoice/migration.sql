-- CreateTable
CREATE TABLE `invoices` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `customer_id` BIGINT UNSIGNED NOT NULL,
    `sales_order_id` BIGINT UNSIGNED NOT NULL,
    `delivery_id` BIGINT UNSIGNED NULL,
    `invoice_number` VARCHAR(50) NOT NULL,
    `currency_uuid` CHAR(36) NOT NULL,
    `posting_date` DATETIME(3) NOT NULL,
    `due_date` DATETIME(3) NOT NULL,
    `subtotal_amount` DECIMAL(20, 4) NOT NULL,
    `tax_amount` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `total_amount` DECIMAL(20, 4) NOT NULL,
    `paid_amount` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `status` ENUM('DRAFT', 'POSTED', 'PARTIALLY_PAID', 'PAID', 'CANCELLED') NOT NULL DEFAULT 'DRAFT',
    `journal_entry_uuid` CHAR(36) NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `invoices_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_invoices_tenant_company_number`(`tenant_id`, `company_uuid`, `invoice_number`),
    INDEX `idx_invoices_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_invoices_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    INDEX `idx_invoices_sales_order_id`(`sales_order_id`),
    INDEX `idx_invoices_customer_id`(`customer_id`),
    INDEX `idx_invoices_delivery_id`(`delivery_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `invoice_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `invoice_id` BIGINT UNSIGNED NOT NULL,
    `sales_order_line_id` BIGINT UNSIGNED NOT NULL,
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

    UNIQUE INDEX `invoice_lines_uuid_key`(`uuid`),
    INDEX `idx_invoice_lines_invoice_id`(`invoice_id`),
    INDEX `idx_invoice_lines_sales_order_line_id`(`sales_order_line_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `invoices` ADD CONSTRAINT `invoices_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `invoices` ADD CONSTRAINT `invoices_sales_order_id_fkey` FOREIGN KEY (`sales_order_id`) REFERENCES `sales_orders`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `invoices` ADD CONSTRAINT `invoices_delivery_id_fkey` FOREIGN KEY (`delivery_id`) REFERENCES `deliveries`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `invoice_lines` ADD CONSTRAINT `invoice_lines_invoice_id_fkey` FOREIGN KEY (`invoice_id`) REFERENCES `invoices`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `invoice_lines` ADD CONSTRAINT `invoice_lines_sales_order_line_id_fkey` FOREIGN KEY (`sales_order_line_id`) REFERENCES `sales_order_lines`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

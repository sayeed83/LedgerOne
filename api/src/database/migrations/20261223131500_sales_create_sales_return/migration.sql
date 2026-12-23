-- CreateTable
CREATE TABLE `sales_returns` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `customer_id` BIGINT UNSIGNED NOT NULL,
    `invoice_id` BIGINT UNSIGNED NOT NULL,
    `warehouse_uuid` CHAR(36) NOT NULL,
    `return_number` VARCHAR(50) NOT NULL,
    `return_date` DATETIME(3) NOT NULL,
    `status` ENUM('REQUESTED', 'APPROVED', 'RECEIVED', 'INSPECTED', 'COMPLETED') NOT NULL DEFAULT 'REQUESTED',
    `credit_note_uuid` CHAR(36) NULL,
    `approved_at` DATETIME(3) NULL,
    `received_at` DATETIME(3) NULL,
    `inspected_at` DATETIME(3) NULL,
    `completed_at` DATETIME(3) NULL,
    `reason` VARCHAR(255) NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `sales_returns_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_sales_returns_tenant_company_number`(`tenant_id`, `company_uuid`, `return_number`),
    INDEX `idx_sales_returns_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_sales_returns_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    INDEX `idx_sales_returns_invoice_id`(`invoice_id`),
    INDEX `idx_sales_returns_customer_id`(`customer_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sales_return_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `sales_return_id` BIGINT UNSIGNED NOT NULL,
    `invoice_line_id` BIGINT UNSIGNED NOT NULL,
    `product_uuid` CHAR(36) NOT NULL,
    `warehouse_uuid` CHAR(36) NOT NULL,
    `quantity_returned` DECIMAL(18, 6) NOT NULL,
    `quantity_resalable` DECIMAL(18, 6) NOT NULL DEFAULT 0.000000,
    `quantity_damaged` DECIMAL(18, 6) NOT NULL DEFAULT 0.000000,
    `stock_movement_uuid` CHAR(36) NULL,
    `inspection_notes` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `sales_return_lines_uuid_key`(`uuid`),
    INDEX `idx_sales_return_lines_sales_return_id`(`sales_return_id`),
    INDEX `idx_sales_return_lines_invoice_line_id`(`invoice_line_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `sales_returns` ADD CONSTRAINT `sales_returns_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `sales_returns` ADD CONSTRAINT `sales_returns_invoice_id_fkey` FOREIGN KEY (`invoice_id`) REFERENCES `invoices`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `sales_return_lines` ADD CONSTRAINT `sales_return_lines_sales_return_id_fkey` FOREIGN KEY (`sales_return_id`) REFERENCES `sales_returns`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `sales_return_lines` ADD CONSTRAINT `sales_return_lines_invoice_line_id_fkey` FOREIGN KEY (`invoice_line_id`) REFERENCES `invoice_lines`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

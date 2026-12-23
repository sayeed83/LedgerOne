-- CreateTable
CREATE TABLE `payments` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `bank_account_id` BIGINT UNSIGNED NOT NULL,
    `payment_number` VARCHAR(50) NOT NULL,
    `payment_date` DATETIME(3) NOT NULL,
    `currency_uuid` CHAR(36) NOT NULL,
    `recipient_type` ENUM('VENDOR', 'EMPLOYEE', 'OTHER') NOT NULL,
    `vendor_uuid` CHAR(36) NULL,
    `employee_uuid` CHAR(36) NULL,
    `counter_account_uuid` CHAR(36) NOT NULL,
    `payment_method` ENUM('CASH', 'BANK_TRANSFER', 'CHEQUE', 'CARD', 'OTHER') NOT NULL,
    `amount` DECIMAL(20, 4) NOT NULL,
    `allow_overdraft` BOOLEAN NOT NULL DEFAULT false,
    `requires_approval` BOOLEAN NOT NULL DEFAULT false,
    `initiator_user_uuid` CHAR(36) NOT NULL,
    `approver_user_uuid` CHAR(36) NULL,
    `rejection_reason` VARCHAR(500) NULL,
    `reference_number` VARCHAR(100) NULL,
    `notes` TEXT NULL,
    `status` ENUM('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'POSTED') NOT NULL DEFAULT 'DRAFT',
    `journal_entry_uuid` CHAR(36) NULL,
    `submitted_at` DATETIME(3) NULL,
    `decided_at` DATETIME(3) NULL,
    `posted_at` DATETIME(3) NULL,
    `reconciled_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `payments_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_payments_tenant_company_number`(`tenant_id`, `company_uuid`, `payment_number`),
    INDEX `idx_payments_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_payments_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    INDEX `idx_payments_bank_account_id`(`bank_account_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_allocations` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `payment_id` BIGINT UNSIGNED NOT NULL,
    `purchase_invoice_uuid` CHAR(36) NOT NULL,
    `allocated_amount` DECIMAL(20, 4) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `payment_allocations_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_payment_allocations_payment_invoice`(`payment_id`, `purchase_invoice_uuid`),
    INDEX `idx_payment_allocations_payment_id`(`payment_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `payments` ADD CONSTRAINT `payments_bank_account_id_fkey` FOREIGN KEY (`bank_account_id`) REFERENCES `bank_accounts`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `payment_allocations` ADD CONSTRAINT `payment_allocations_payment_id_fkey` FOREIGN KEY (`payment_id`) REFERENCES `payments`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

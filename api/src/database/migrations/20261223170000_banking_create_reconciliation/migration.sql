-- CreateTable
CREATE TABLE `bank_reconciliations` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `bank_account_id` BIGINT UNSIGNED NOT NULL,
    `fiscal_period_uuid` CHAR(36) NULL,
    `statement_date` DATETIME(3) NOT NULL,
    `statement_ending_balance` DECIMAL(20, 4) NOT NULL,
    `system_balance` DECIMAL(20, 4) NOT NULL,
    `adjusted_system_balance` DECIMAL(20, 4) NOT NULL,
    `timing_difference_total` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `difference_amount` DECIMAL(20, 4) NOT NULL,
    `status` ENUM('IN_PROGRESS', 'MATCHED', 'COMPLETED') NOT NULL DEFAULT 'IN_PROGRESS',
    `prepared_by_user_uuid` CHAR(36) NOT NULL,
    `approved_by_user_uuid` CHAR(36) NULL,
    `matched_at` DATETIME(3) NULL,
    `completed_at` DATETIME(3) NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `bank_reconciliations_uuid_key`(`uuid`),
    INDEX `idx_bank_reconciliations_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_bank_reconciliations_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    INDEX `idx_bank_reconciliations_bank_account_id`(`bank_account_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bank_reconciliation_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `reconciliation_id` BIGINT UNSIGNED NOT NULL,
    `line_type` ENUM('RECEIPT', 'PAYMENT', 'BANK_FEE', 'INTEREST', 'TIMING_DIFFERENCE', 'ADJUSTMENT') NOT NULL,
    `reference_uuid` CHAR(36) NULL,
    `description` VARCHAR(255) NOT NULL,
    `amount` DECIMAL(20, 4) NOT NULL,
    `is_cleared` BOOLEAN NOT NULL DEFAULT false,
    `journal_entry_uuid` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `bank_reconciliation_lines_uuid_key`(`uuid`),
    INDEX `idx_bank_reconciliation_lines_reconciliation_id`(`reconciliation_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `bank_reconciliations` ADD CONSTRAINT `bank_reconciliations_bank_account_id_fkey` FOREIGN KEY (`bank_account_id`) REFERENCES `bank_accounts`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `bank_reconciliation_lines` ADD CONSTRAINT `bank_reconciliation_lines_reconciliation_id_fkey` FOREIGN KEY (`reconciliation_id`) REFERENCES `bank_reconciliations`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

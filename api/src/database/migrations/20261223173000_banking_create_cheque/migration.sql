-- CreateTable
CREATE TABLE `cheques` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `bank_account_id` BIGINT UNSIGNED NOT NULL,
    `receipt_id` BIGINT UNSIGNED NULL,
    `payment_id` BIGINT UNSIGNED NULL,
    `cheque_number` VARCHAR(50) NOT NULL,
    `direction` ENUM('INCOMING', 'OUTGOING') NOT NULL,
    `issue_date` DATETIME(3) NOT NULL,
    `expected_clear_date` DATETIME(3) NULL,
    `amount` DECIMAL(20, 4) NOT NULL,
    `status` ENUM('ISSUED', 'CLEARED', 'BOUNCED', 'CANCELLED') NOT NULL DEFAULT 'ISSUED',
    `cleared_at` DATETIME(3) NULL,
    `bounced_at` DATETIME(3) NULL,
    `cancelled_at` DATETIME(3) NULL,
    `reversal_journal_entry_uuid` CHAR(36) NULL,
    `reason` VARCHAR(255) NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `cheques_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_cheques_receipt_id`(`receipt_id`),
    UNIQUE INDEX `uq_cheques_payment_id`(`payment_id`),
    UNIQUE INDEX `uq_cheques_tenant_bank_number`(`tenant_id`, `bank_account_id`, `cheque_number`),
    INDEX `idx_cheques_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_cheques_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `cheques` ADD CONSTRAINT `cheques_bank_account_id_fkey` FOREIGN KEY (`bank_account_id`) REFERENCES `bank_accounts`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `cheques` ADD CONSTRAINT `cheques_receipt_id_fkey` FOREIGN KEY (`receipt_id`) REFERENCES `receipts`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `cheques` ADD CONSTRAINT `cheques_payment_id_fkey` FOREIGN KEY (`payment_id`) REFERENCES `payments`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

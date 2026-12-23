-- CreateTable (Ch.72 CRM Opportunities, ADR-033)
CREATE TABLE `opportunities` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `lead_id` BIGINT UNSIGNED NULL,
    `crm_customer_uuid` CHAR(36) NULL,
    `title` VARCHAR(150) NOT NULL,
    `currency_uuid` CHAR(36) NOT NULL,
    `stage` ENUM('QUALIFICATION', 'NEEDS_ANALYSIS', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST') NOT NULL DEFAULT 'QUALIFICATION',
    `estimated_value` DECIMAL(20, 4) NOT NULL,
    `probability_percent` DECIMAL(5, 2) NOT NULL,
    `weighted_value` DECIMAL(20, 4) NOT NULL,
    `expected_close_date` DATETIME(3) NOT NULL,
    `loss_reason` ENUM('PRICE', 'COMPETITOR', 'TIMING', 'NO_BUDGET', 'NO_DECISION', 'REQUIREMENTS_MISMATCH', 'OTHER') NULL,
    `loss_notes` VARCHAR(255) NULL,
    `sales_quotation_uuid` CHAR(36) NULL,
    `sales_order_uuid` CHAR(36) NULL,
    `closed_at` DATETIME(3) NULL,
    `owner_user_uuid` CHAR(36) NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `opportunities_uuid_key`(`uuid`),
    INDEX `idx_opportunities_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_opportunities_tenant_company_stage`(`tenant_id`, `company_uuid`, `stage`),
    INDEX `idx_opportunities_lead_id`(`lead_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `opportunities` ADD CONSTRAINT `opportunities_lead_id_fkey` FOREIGN KEY (`lead_id`) REFERENCES `leads`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

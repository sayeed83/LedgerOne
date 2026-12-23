-- CreateTable (Ch.71 CRM Leads, ADR-032)
CREATE TABLE `leads` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `full_name` VARCHAR(150) NOT NULL,
    `organization_name` VARCHAR(150) NULL,
    `email` VARCHAR(150) NULL,
    `phone` VARCHAR(50) NULL,
    `source` ENUM('WEBSITE', 'REFERRAL', 'TRADE_SHOW', 'COLD_OUTREACH', 'PARTNER', 'SOCIAL_MEDIA', 'OTHER') NOT NULL,
    `status` ENUM('NEW', 'CONTACTED', 'QUALIFIED', 'DISQUALIFIED', 'CONVERTED') NOT NULL DEFAULT 'NEW',
    `disqualification_reason` VARCHAR(255) NULL,
    `converted_opportunity_uuid` CHAR(36) NULL,
    `owner_user_uuid` CHAR(36) NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `leads_uuid_key`(`uuid`),
    INDEX `idx_leads_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_leads_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    INDEX `idx_leads_tenant_company_source`(`tenant_id`, `company_uuid`, `source`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

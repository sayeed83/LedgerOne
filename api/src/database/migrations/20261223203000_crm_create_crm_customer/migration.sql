-- CreateTable (Ch.74 CRM Customers, ADR-035)
CREATE TABLE `crm_customers` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `display_name` VARCHAR(150) NOT NULL,
    `email` VARCHAR(150) NULL,
    `phone` VARCHAR(50) NULL,
    `lead_source` ENUM('WEBSITE', 'REFERRAL', 'TRADE_SHOW', 'COLD_OUTREACH', 'PARTNER', 'SOCIAL_MEDIA', 'OTHER') NULL,
    `communication_preference` ENUM('EMAIL', 'PHONE', 'IN_PERSON', 'WHATSAPP', 'OTHER') NOT NULL DEFAULT 'EMAIL',
    `relationship_owner_user_uuid` CHAR(36) NOT NULL,
    `sales_customer_uuid` CHAR(36) NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `crm_customers_uuid_key`(`uuid`),
    INDEX `idx_crm_customers_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_crm_customers_tenant_company_owner`(`tenant_id`, `company_uuid`, `relationship_owner_user_uuid`),
    INDEX `idx_crm_customers_sales_customer_uuid`(`sales_customer_uuid`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

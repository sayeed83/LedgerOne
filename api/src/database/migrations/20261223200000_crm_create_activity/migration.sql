-- CreateTable (Ch.73 CRM Activities, ADR-034)
CREATE TABLE `activities` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `lead_id` BIGINT UNSIGNED NULL,
    `opportunity_id` BIGINT UNSIGNED NULL,
    `crm_customer_uuid` CHAR(36) NULL,
    `activity_type` ENUM('CALL', 'EMAIL', 'MEETING', 'TASK') NOT NULL,
    `status` ENUM('SCHEDULED', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'SCHEDULED',
    `subject` VARCHAR(150) NOT NULL,
    `activity_date` DATETIME(3) NOT NULL,
    `assigned_user_uuid` CHAR(36) NOT NULL,
    `outcome` VARCHAR(255) NULL,
    `notes` TEXT NULL,
    `completed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `activities_uuid_key`(`uuid`),
    INDEX `idx_activities_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_activities_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    INDEX `idx_activities_lead_id`(`lead_id`),
    INDEX `idx_activities_opportunity_id`(`opportunity_id`),
    INDEX `idx_activities_crm_customer_uuid`(`crm_customer_uuid`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `activities` ADD CONSTRAINT `activities_lead_id_fkey` FOREIGN KEY (`lead_id`) REFERENCES `leads`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `activities` ADD CONSTRAINT `activities_opportunity_id_fkey` FOREIGN KEY (`opportunity_id`) REFERENCES `opportunities`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

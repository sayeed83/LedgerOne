-- CreateTable
CREATE TABLE `purchase_requests` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `department_uuid` CHAR(36) NULL,
    `requester_user_uuid` CHAR(36) NOT NULL,
    `approver_user_uuid` CHAR(36) NULL,
    `request_number` VARCHAR(50) NOT NULL,
    `request_date` DATETIME(3) NOT NULL,
    `needed_by_date` DATETIME(3) NULL,
    `status` ENUM('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'CONVERTED') NOT NULL DEFAULT 'DRAFT',
    `justification` TEXT NULL,
    `rejection_reason` VARCHAR(500) NULL,
    `submitted_at` DATETIME(3) NULL,
    `decided_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `purchase_requests_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_purchase_requests_tenant_company_number`(`tenant_id`, `company_uuid`, `request_number`),
    INDEX `idx_purchase_requests_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_purchase_requests_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `purchase_request_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `purchase_request_id` BIGINT UNSIGNED NOT NULL,
    `product_uuid` CHAR(36) NULL,
    `description` VARCHAR(255) NULL,
    `quantity` DECIMAL(18, 6) NOT NULL,
    `estimated_unit_price` DECIMAL(20, 4) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `purchase_request_lines_uuid_key`(`uuid`),
    INDEX `idx_purchase_request_lines_request_id`(`purchase_request_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `purchase_request_lines` ADD CONSTRAINT `purchase_request_lines_purchase_request_id_fkey` FOREIGN KEY (`purchase_request_id`) REFERENCES `purchase_requests`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

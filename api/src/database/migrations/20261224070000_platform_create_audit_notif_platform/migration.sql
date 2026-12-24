-- CreateTable
CREATE TABLE `audit_logs` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NULL,
    `actor_user_uuid` CHAR(36) NOT NULL,
    `actor_type` ENUM('USER', 'SYSTEM', 'API_INTEGRATION') NOT NULL DEFAULT 'USER',
    `action` VARCHAR(100) NOT NULL,
    `entity_type` VARCHAR(80) NOT NULL,
    `entity_uuid` CHAR(36) NULL,
    `before_values` JSON NULL,
    `after_values` JSON NULL,
    `reason` VARCHAR(500) NULL,
    `ip_address` VARCHAR(64) NULL,
    `user_agent` VARCHAR(255) NULL,
    `retention_until` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `audit_logs_uuid_key`(`uuid`),
    INDEX `idx_audit_logs_tenant_created_at`(`tenant_id`, `created_at`),
    INDEX `idx_audit_logs_tenant_entity`(`tenant_id`, `entity_type`, `entity_uuid`),
    INDEX `idx_audit_logs_tenant_actor`(`tenant_id`, `actor_user_uuid`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notification_preferences` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `user_uuid` CHAR(36) NOT NULL,
    `channel` ENUM('IN_APP', 'EMAIL', 'SMS') NOT NULL,
    `is_enabled` BOOLEAN NOT NULL DEFAULT true,
    `digest_enabled` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `notification_preferences_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_notification_prefs_tenant_user_channel`(`tenant_id`, `user_uuid`, `channel`),
    INDEX `idx_notification_prefs_tenant_user`(`tenant_id`, `user_uuid`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notifications` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NULL,
    `recipient_user_uuid` CHAR(36) NOT NULL,
    `event_type` VARCHAR(80) NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `message` VARCHAR(500) NOT NULL,
    `channel` ENUM('IN_APP', 'EMAIL', 'SMS') NOT NULL DEFAULT 'IN_APP',
    `severity` ENUM('INFO', 'ACTION_REQUIRED', 'URGENT') NOT NULL DEFAULT 'INFO',
    `status` ENUM('PENDING', 'SENT', 'READ', 'FAILED') NOT NULL DEFAULT 'SENT',
    `reference_type` VARCHAR(80) NULL,
    `reference_uuid` CHAR(36) NULL,
    `sent_at` DATETIME(3) NULL,
    `read_at` DATETIME(3) NULL,
    `failure_reason` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `notifications_uuid_key`(`uuid`),
    INDEX `idx_notifications_tenant_recipient_status`(`tenant_id`, `recipient_user_uuid`, `status`),
    INDEX `idx_notifications_tenant_created_at`(`tenant_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `attachments` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `entity_type` VARCHAR(80) NOT NULL,
    `entity_uuid` CHAR(36) NOT NULL,
    `file_name` VARCHAR(255) NOT NULL,
    `mime_type` VARCHAR(120) NOT NULL,
    `size_bytes` INT UNSIGNED NOT NULL,
    `storage_key` VARCHAR(255) NOT NULL,
    `required_permission_key` VARCHAR(120) NOT NULL,
    `uploaded_by_user_uuid` CHAR(36) NOT NULL,
    `retention_until` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `attachments_uuid_key`(`uuid`),
    UNIQUE INDEX `attachments_storage_key_key`(`storage_key`),
    INDEX `idx_attachments_tenant_entity`(`tenant_id`, `entity_type`, `entity_uuid`),
    INDEX `idx_attachments_tenant_company`(`tenant_id`, `company_uuid`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `import_jobs` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `target_type` ENUM('PRODUCT', 'CUSTOMER', 'VENDOR', 'OPENING_BALANCE') NOT NULL,
    `file_name` VARCHAR(255) NOT NULL,
    `status` ENUM('UPLOADED', 'VALIDATED', 'PROCESSING', 'COMPLETED', 'FAILED') NOT NULL DEFAULT 'UPLOADED',
    `total_rows` INT UNSIGNED NOT NULL DEFAULT 0,
    `success_rows` INT UNSIGNED NOT NULL DEFAULT 0,
    `failed_rows` INT UNSIGNED NOT NULL DEFAULT 0,
    `error_report` JSON NULL,
    `initiated_by_user_uuid` CHAR(36) NOT NULL,
    `approved_by_user_uuid` CHAR(36) NULL,
    `completed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `import_jobs_uuid_key`(`uuid`),
    INDEX `idx_import_jobs_tenant_company_created`(`tenant_id`, `company_uuid`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `export_logs` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `target_type` ENUM('FINANCIAL_OVERVIEW', 'OPERATIONAL_REPORT', 'CUSTOMERS', 'VENDORS', 'INVOICES', 'EMPLOYEES', 'GST_SUMMARY') NOT NULL,
    `format` ENUM('CSV', 'JSON', 'PDF') NOT NULL,
    `date_from` DATETIME(3) NULL,
    `date_to` DATETIME(3) NULL,
    `row_count` INT UNSIGNED NOT NULL DEFAULT 0,
    `exported_by_user_uuid` CHAR(36) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `export_logs_uuid_key`(`uuid`),
    INDEX `idx_export_logs_tenant_company_created`(`tenant_id`, `company_uuid`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `api_integrations` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `description` VARCHAR(255) NULL,
    `client_id` VARCHAR(80) NOT NULL,
    `secret_hash` VARCHAR(128) NULL,
    `secret_prefix` VARCHAR(16) NULL,
    `granted_scopes` JSON NOT NULL,
    `status` ENUM('REQUESTED', 'AUTHORIZED', 'ACTIVE', 'REVOKED') NOT NULL DEFAULT 'REQUESTED',
    `authorized_by_user_uuid` CHAR(36) NULL,
    `authorized_at` DATETIME(3) NULL,
    `revoked_by_user_uuid` CHAR(36) NULL,
    `revoked_at` DATETIME(3) NULL,
    `revocation_reason` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `api_integrations_uuid_key`(`uuid`),
    UNIQUE INDEX `api_integrations_client_id_key`(`client_id`),
    INDEX `idx_api_integrations_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

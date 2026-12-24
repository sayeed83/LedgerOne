-- CreateTable (Part 11 Reporting: Dashboards & KPIs, ADR-040)
CREATE TABLE `dashboards` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `description` VARCHAR(255) NULL,
    `role_name` VARCHAR(80) NOT NULL,
    `is_default` BOOLEAN NOT NULL DEFAULT false,
    `widgets` JSON NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `dashboards_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_dashboards_tenant_company_name`(`tenant_id`, `company_uuid`, `name`),
    INDEX `idx_dashboards_tenant_company`(`tenant_id`, `company_uuid`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `kpi_definitions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `code` VARCHAR(50) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `formula_description` VARCHAR(500) NOT NULL,
    `metric_key` ENUM('NET_REVENUE', 'OUTSTANDING_AR', 'OUTSTANDING_AP', 'WEIGHTED_PIPELINE', 'OPEN_OPPORTUNITY_COUNT', 'ACTIVE_EMPLOYEES', 'PAYROLL_GROSS_COST', 'LEAD_CONVERSION_RATE', 'GROSS_MARGIN_PERCENT') NOT NULL,
    `unit` ENUM('CURRENCY', 'PERCENT', 'COUNT', 'DAYS') NOT NULL,
    `target_value` DECIMAL(20, 4) NULL,
    `cadence` ENUM('REAL_TIME', 'DAILY', 'MONTHLY', 'QUARTERLY') NOT NULL DEFAULT 'MONTHLY',
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `kpi_definitions_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_kpi_definitions_tenant_company_code`(`tenant_id`, `company_uuid`, `code`),
    INDEX `idx_kpi_definitions_tenant_company`(`tenant_id`, `company_uuid`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

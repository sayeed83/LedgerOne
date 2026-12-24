-- AlterTable (Ch.41 Blocker 1 resolution, ADR-044)
ALTER TABLE `products` ADD COLUMN `is_serial_tracked` BOOLEAN NOT NULL DEFAULT false;

-- Wave A: Governance (Ch.8, 9, 13, 14 — ADR-042)
CREATE TABLE `time_zone_settings` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NULL,
    `branch_uuid` CHAR(36) NULL,
    `iana_zone` VARCHAR(80) NOT NULL,
    `is_default` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `time_zone_settings_uuid_key`(`uuid`),
    INDEX `idx_time_zone_settings_scope`(`tenant_id`, `company_uuid`, `branch_uuid`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `business_locations` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `branch_uuid` CHAR(36) NULL,
    `name` VARCHAR(120) NOT NULL,
    `location_type` ENUM('REGISTERED', 'BILLING', 'SHIPPING', 'WAREHOUSE') NOT NULL,
    `address_line1` VARCHAR(255) NOT NULL,
    `address_line2` VARCHAR(255) NULL,
    `city` VARCHAR(120) NULL,
    `region` VARCHAR(120) NULL,
    `postal_code` VARCHAR(20) NULL,
    `country_code` CHAR(2) NOT NULL,
    `default_tax_group_uuid` CHAR(36) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,
    UNIQUE INDEX `business_locations_uuid_key`(`uuid`),
    INDEX `idx_business_locations_tenant_company_type`(`tenant_id`, `company_uuid`, `location_type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `approval_workflows` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `entity_type` VARCHAR(80) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `threshold_amount` DECIMAL(20, 4) NOT NULL DEFAULT 0,
    `approver_role` VARCHAR(80) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `approval_workflows_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_approval_workflows_tenant_company_entity_name`(`tenant_id`, `company_uuid`, `entity_type`, `name`),
    INDEX `idx_approval_workflows_tenant_company_entity`(`tenant_id`, `company_uuid`, `entity_type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `approval_requests` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `workflow_id` BIGINT UNSIGNED NOT NULL,
    `entity_type` VARCHAR(80) NOT NULL,
    `entity_uuid` CHAR(36) NOT NULL,
    `amount` DECIMAL(20, 4) NOT NULL DEFAULT 0,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `submitter_user_uuid` CHAR(36) NOT NULL,
    `approver_user_uuid` CHAR(36) NULL,
    `decision_notes` VARCHAR(500) NULL,
    `decided_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `approval_requests_uuid_key`(`uuid`),
    INDEX `idx_approval_requests_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    INDEX `idx_approval_requests_workflow_id`(`workflow_id`),
    CONSTRAINT `approval_requests_workflow_id_fkey` FOREIGN KEY (`workflow_id`) REFERENCES `approval_workflows`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION,
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `delegations` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `delegator_user_uuid` CHAR(36) NOT NULL,
    `delegate_user_uuid` CHAR(36) NOT NULL,
    `scope` VARCHAR(120) NOT NULL,
    `start_date` DATETIME(3) NOT NULL,
    `end_date` DATETIME(3) NOT NULL,
    `reason` VARCHAR(255) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `delegations_uuid_key`(`uuid`),
    INDEX `idx_delegations_tenant_company_delegator`(`tenant_id`, `company_uuid`, `delegator_user_uuid`),
    INDEX `idx_delegations_tenant_delegate_active`(`tenant_id`, `delegate_user_uuid`, `is_active`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Wave B: Accounting Extensions (Ch.21-23, 28-30, 32 — ADR-043)
CREATE TABLE `voucher_types` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `code` VARCHAR(30) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `prefix` VARCHAR(16) NOT NULL,
    `description` VARCHAR(255) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `voucher_types_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_voucher_types_tenant_company_code`(`tenant_id`, `company_uuid`, `code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `posting_rules` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `voucher_type_id` BIGINT UNSIGNED NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `debit_account_uuid` CHAR(36) NOT NULL,
    `credit_account_uuid` CHAR(36) NOT NULL,
    `description` VARCHAR(255) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `posting_rules_uuid_key`(`uuid`),
    INDEX `idx_posting_rules_tenant_company_type`(`tenant_id`, `company_uuid`, `voucher_type_id`),
    CONSTRAINT `posting_rules_voucher_type_id_fkey` FOREIGN KEY (`voucher_type_id`) REFERENCES `voucher_types`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION,
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `vouchers` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `voucher_type_id` BIGINT UNSIGNED NOT NULL,
    `voucher_number` VARCHAR(50) NOT NULL,
    `voucher_date` DATETIME(3) NOT NULL,
    `currency_uuid` CHAR(36) NOT NULL,
    `foreign_amount` DECIMAL(20, 4) NOT NULL,
    `exchange_rate` DECIMAL(20, 10) NOT NULL DEFAULT 1,
    `base_amount` DECIMAL(20, 4) NOT NULL,
    `cost_center_uuid` CHAR(36) NULL,
    `narration` VARCHAR(500) NULL,
    `status` ENUM('DRAFT', 'POSTED', 'CANCELLED') NOT NULL DEFAULT 'DRAFT',
    `journal_entry_uuid` CHAR(36) NULL,
    `reversal_journal_entry_uuid` CHAR(36) NULL,
    `posted_at` DATETIME(3) NULL,
    `cancelled_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `vouchers_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_vouchers_tenant_company_number`(`tenant_id`, `company_uuid`, `voucher_number`),
    INDEX `idx_vouchers_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    CONSTRAINT `vouchers_voucher_type_id_fkey` FOREIGN KEY (`voucher_type_id`) REFERENCES `voucher_types`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION,
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `cost_centers` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `code` VARCHAR(32) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `parent_cost_center_id` BIGINT UNSIGNED NULL,
    `requires_for_expenses` BOOLEAN NOT NULL DEFAULT false,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `cost_centers_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_cost_centers_tenant_company_code`(`tenant_id`, `company_uuid`, `code`),
    CONSTRAINT `cost_centers_parent_cost_center_id_fkey` FOREIGN KEY (`parent_cost_center_id`) REFERENCES `cost_centers`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION,
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `budgets` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `financial_year_uuid` CHAR(36) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `currency_uuid` CHAR(36) NOT NULL,
    `total_budgeted` DECIMAL(20, 4) NOT NULL DEFAULT 0,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `budgets_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_budgets_tenant_company_name`(`tenant_id`, `company_uuid`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `budget_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `budget_id` BIGINT UNSIGNED NOT NULL,
    `account_uuid` CHAR(36) NOT NULL,
    `cost_center_id` BIGINT UNSIGNED NULL,
    `budgeted_amount` DECIMAL(20, 4) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `budget_lines_uuid_key`(`uuid`),
    INDEX `idx_budget_lines_budget_id`(`budget_id`),
    CONSTRAINT `budget_lines_budget_id_fkey` FOREIGN KEY (`budget_id`) REFERENCES `budgets`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT `budget_lines_cost_center_id_fkey` FOREIGN KEY (`cost_center_id`) REFERENCES `cost_centers`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION,
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `currency_revaluations` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `from_currency_uuid` CHAR(36) NOT NULL,
    `to_currency_uuid` CHAR(36) NOT NULL,
    `as_of_date` DATETIME(3) NOT NULL,
    `foreign_amount` DECIMAL(20, 4) NOT NULL,
    `original_rate` DECIMAL(20, 10) NOT NULL,
    `revaluation_rate` DECIMAL(20, 10) NOT NULL,
    `fx_gain_loss_amount` DECIMAL(20, 4) NOT NULL,
    `is_realized` BOOLEAN NOT NULL DEFAULT false,
    `notes` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE INDEX `currency_revaluations_uuid_key`(`uuid`),
    INDEX `idx_currency_revaluations_tenant_company_date`(`tenant_id`, `company_uuid`, `as_of_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `financial_closings` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `fiscal_period_uuid` CHAR(36) NOT NULL,
    `status` ENUM('OPEN', 'IN_PROGRESS', 'CLOSED') NOT NULL DEFAULT 'OPEN',
    `trial_balance_ok` BOOLEAN NOT NULL DEFAULT false,
    `fx_revalued_ok` BOOLEAN NOT NULL DEFAULT false,
    `bank_reconciled_ok` BOOLEAN NOT NULL DEFAULT false,
    `closed_by_user_uuid` CHAR(36) NULL,
    `closed_at` DATETIME(3) NULL,
    `notes` VARCHAR(500) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `financial_closings_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_financial_closings_tenant_company_period`(`tenant_id`, `company_uuid`, `fiscal_period_uuid`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Wave C: Inventory Extensions (Ch.41 Serial Numbers, Ch.43 Stock Valuation — ADR-044)
CREATE TABLE `serial_numbers` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `product_uuid` CHAR(36) NOT NULL,
    `serial_number` VARCHAR(100) NOT NULL,
    `status` ENUM('IN_STOCK', 'SOLD', 'RETURNED', 'DISPOSED') NOT NULL DEFAULT 'IN_STOCK',
    `warehouse_uuid` CHAR(36) NULL,
    `customer_uuid` CHAR(36) NULL,
    `warranty_expiry_date` DATETIME(3) NULL,
    `notes` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `serial_numbers_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_serial_numbers_tenant_company_serial`(`tenant_id`, `company_uuid`, `serial_number`),
    INDEX `idx_serial_numbers_tenant_product_status`(`tenant_id`, `product_uuid`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `stock_movement_serials` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `stock_movement_uuid` CHAR(36) NOT NULL,
    `serial_number_id` BIGINT UNSIGNED NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE INDEX `stock_movement_serials_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_stock_movement_serials_pair`(`stock_movement_uuid`, `serial_number_id`),
    CONSTRAINT `stock_movement_serials_serial_number_id_fkey` FOREIGN KEY (`serial_number_id`) REFERENCES `serial_numbers`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION,
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `stock_valuation_policies` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `method` ENUM('FIFO', 'WEIGHTED_AVERAGE') NOT NULL DEFAULT 'FIFO',
    `last_change_reason` VARCHAR(255) NULL,
    `policy_changed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `stock_valuation_policies_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_stock_valuation_policies_tenant_company`(`tenant_id`, `company_uuid`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `stock_valuation_layers` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `product_uuid` CHAR(36) NOT NULL,
    `warehouse_uuid` CHAR(36) NOT NULL,
    `quantity_received` DECIMAL(18, 6) NOT NULL,
    `quantity_remaining` DECIMAL(18, 6) NOT NULL,
    `unit_cost` DECIMAL(20, 4) NOT NULL,
    `received_at` DATETIME(3) NOT NULL,
    `reference_uuid` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `stock_valuation_layers_uuid_key`(`uuid`),
    INDEX `idx_stock_valuation_layers_lookup`(`tenant_id`, `company_uuid`, `product_uuid`, `received_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

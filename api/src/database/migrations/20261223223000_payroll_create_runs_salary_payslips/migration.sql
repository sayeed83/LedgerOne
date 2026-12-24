-- CreateTable (Ch.78 Payroll Runs, Ch.79 Salary Structures, Ch.80 Payslips, ADR-039)
CREATE TABLE `salary_structures` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `employee_id` BIGINT UNSIGNED NOT NULL,
    `currency_uuid` CHAR(36) NOT NULL,
    `base_salary` DECIMAL(20, 4) NOT NULL,
    `allowances_total` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `income_tax_rate` DECIMAL(7, 4) NOT NULL DEFAULT 0.0000,
    `insurance_rate` DECIMAL(7, 4) NOT NULL DEFAULT 0.0000,
    `other_deductions_total` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `effective_from` DATETIME(3) NOT NULL,
    `effective_to` DATETIME(3) NULL,
    `notes` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `salary_structures_uuid_key`(`uuid`),
    INDEX `idx_salary_structures_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_salary_structures_emp_dates`(`employee_id`, `effective_from`, `effective_to`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payroll_runs` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `run_number` VARCHAR(50) NOT NULL,
    `currency_uuid` CHAR(36) NOT NULL,
    `period_start` DATETIME(3) NOT NULL,
    `period_end` DATETIME(3) NOT NULL,
    `posting_date` DATETIME(3) NOT NULL,
    `is_off_cycle` BOOLEAN NOT NULL DEFAULT false,
    `status` ENUM('INITIATED', 'CALCULATED', 'REVIEWED', 'APPROVED', 'POSTED', 'DISBURSED') NOT NULL DEFAULT 'INITIATED',
    `total_gross_pay` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `total_deductions` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `total_net_pay` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `initiated_by_user_uuid` CHAR(36) NOT NULL,
    `approved_by_user_uuid` CHAR(36) NULL,
    `approved_at` DATETIME(3) NULL,
    `journal_entry_uuid` CHAR(36) NULL,
    `disbursed_at` DATETIME(3) NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `payroll_runs_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_payroll_runs_tenant_company_number`(`tenant_id`, `company_uuid`, `run_number`),
    INDEX `idx_payroll_runs_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payslips` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `payroll_run_id` BIGINT UNSIGNED NOT NULL,
    `employee_id` BIGINT UNSIGNED NOT NULL,
    `period_start` DATETIME(3) NOT NULL,
    `period_end` DATETIME(3) NOT NULL,
    `currency_uuid` CHAR(36) NOT NULL,
    `base_pay` DECIMAL(20, 4) NOT NULL,
    `allowances_amount` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `gross_pay` DECIMAL(20, 4) NOT NULL,
    `income_tax_amount` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `insurance_amount` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `other_deductions_amount` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `unpaid_leave_deduction` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `total_deductions` DECIMAL(20, 4) NOT NULL DEFAULT 0.0000,
    `net_pay` DECIMAL(20, 4) NOT NULL,
    `issued_at` DATETIME(3) NULL,
    `adjustment_of_payslip_uuid` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `payslips_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_payslips_tenant_run_employee`(`tenant_id`, `payroll_run_id`, `employee_id`),
    INDEX `idx_payslips_tenant_company`(`tenant_id`, `company_uuid`),
    INDEX `idx_payslips_employee_id`(`employee_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `salary_structures` ADD CONSTRAINT `salary_structures_employee_id_fkey` FOREIGN KEY (`employee_id`) REFERENCES `employees`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `payslips` ADD CONSTRAINT `payslips_payroll_run_id_fkey` FOREIGN KEY (`payroll_run_id`) REFERENCES `payroll_runs`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `payslips` ADD CONSTRAINT `payslips_employee_id_fkey` FOREIGN KEY (`employee_id`) REFERENCES `employees`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

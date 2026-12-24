-- CreateTable (Ch.77 Payroll Leave Balances & Requests, ADR-038)
CREATE TABLE `leave_balances` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `employee_id` BIGINT UNSIGNED NOT NULL,
    `leave_type` ENUM('VACATION', 'SICK', 'PERSONAL', 'BEREAVEMENT', 'UNPAID') NOT NULL,
    `year` INTEGER NOT NULL,
    `accrued_days` DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
    `used_days` DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `leave_balances_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_leave_balances_tenant_emp_type_year`(`tenant_id`, `employee_id`, `leave_type`, `year`),
    INDEX `idx_leave_balances_tenant_company_year`(`tenant_id`, `company_uuid`, `year`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `leave_requests` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `employee_id` BIGINT UNSIGNED NOT NULL,
    `leave_type` ENUM('VACATION', 'SICK', 'PERSONAL', 'BEREAVEMENT', 'UNPAID') NOT NULL,
    `is_paid` BOOLEAN NOT NULL,
    `start_date` DATETIME(3) NOT NULL,
    `end_date` DATETIME(3) NOT NULL,
    `days_requested` DECIMAL(6, 2) NOT NULL,
    `status` ENUM('REQUESTED', 'APPROVED', 'REJECTED', 'TAKEN') NOT NULL DEFAULT 'REQUESTED',
    `requested_by_user_uuid` CHAR(36) NOT NULL,
    `approved_by_user_uuid` CHAR(36) NULL,
    `approved_at` DATETIME(3) NULL,
    `rejection_reason` VARCHAR(255) NULL,
    `reason` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `leave_requests_uuid_key`(`uuid`),
    INDEX `idx_leave_requests_tenant_company_status`(`tenant_id`, `company_uuid`, `status`),
    INDEX `idx_leave_requests_employee_dates`(`employee_id`, `start_date`, `end_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `leave_balances` ADD CONSTRAINT `leave_balances_employee_id_fkey` FOREIGN KEY (`employee_id`) REFERENCES `employees`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `leave_requests` ADD CONSTRAINT `leave_requests_employee_id_fkey` FOREIGN KEY (`employee_id`) REFERENCES `employees`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- CreateTable (Ch.76 Payroll Attendance, ADR-037)
CREATE TABLE `attendances` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` CHAR(36) NOT NULL,
    `tenant_id` BIGINT UNSIGNED NOT NULL,
    `company_uuid` CHAR(36) NOT NULL,
    `employee_id` BIGINT UNSIGNED NOT NULL,
    `attendance_date` DATETIME(3) NOT NULL,
    `status` ENUM('PRESENT', 'ABSENT', 'HALF_DAY', 'ON_LEAVE_PAID', 'ON_LEAVE_UNPAID') NOT NULL,
    `clock_in_at` DATETIME(3) NULL,
    `clock_out_at` DATETIME(3) NULL,
    `regular_hours` DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
    `overtime_hours` DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
    `is_locked` BOOLEAN NOT NULL DEFAULT false,
    `locked_at` DATETIME(3) NULL,
    `notes` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `attendances_uuid_key`(`uuid`),
    UNIQUE INDEX `uq_attendances_tenant_employee_date`(`tenant_id`, `employee_id`, `attendance_date`),
    INDEX `idx_attendances_tenant_company_date`(`tenant_id`, `company_uuid`, `attendance_date`),
    INDEX `idx_attendances_employee_id`(`employee_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `attendances` ADD CONSTRAINT `attendances_employee_id_fkey` FOREIGN KEY (`employee_id`) REFERENCES `employees`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

import {
  confirmEmployee,
  createEmployee,
  getEmployee,
  linkEmployeeUser,
  listEmployeesByCompany,
  placeEmployeeOnLeave,
  returnEmployeeFromLeave,
  terminateEmployee,
  updateEmployee,
  updateEmployeeCompensation,
} from "./employee.service";
import { EmployeeStatus } from "../domain/enums/employee-status.enum";
import {
  EmployeeCodeAlreadyExistsError,
  EmployeeImmutableError,
  EmployeeNotFoundError,
  EmployeeValidationError,
  InvalidEmployeeStatusTransitionError,
  PermissionDeniedError,
} from "../domain/errors/payroll.errors";
import {
  ACTOR_USER_UUID,
  buildEmployee,
  COMPANY_UUID,
  createPayrollDeps,
  CURRENCY_UUID,
  DEPARTMENT_UUID,
  EMPLOYEE_UUID,
  LINKED_USER_UUID,
} from "./test-support/fixtures";

const TENANT_ID = 1n;

describe("Employee service (Ch.75, EMP-001–EMP-004, Example 75.11, ADR-036)", () => {
  it("creates an Employee on probation, rejects duplicate codes, and links User explicitly (EMP-001, EMP-004)", async () => {
    const deps = createPayrollDeps();
    deps.repository.findEmployeeByCode.mockResolvedValue(null);
    deps.repository.createEmployee.mockImplementation(async (_t, props) =>
      buildEmployee({
        employeeCode: props.employeeCode,
        fullName: props.fullName,
        departmentUuid: props.departmentUuid,
        userUuid: props.userUuid ?? null,
      }),
    );

    const created = await createEmployee(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        companyUuid: COMPANY_UUID,
        departmentUuid: DEPARTMENT_UUID,
        employeeCode: "EMP-001",
        fullName: "Priya Sharma",
        hireDate: new Date("2027-03-01T00:00:00.000Z"),
        linkedUserUuid: LINKED_USER_UUID,
      },
      deps,
    );
    expect(created.status).toBe(EmployeeStatus.OnProbation);
    expect(created.userUuid).toBe(LINKED_USER_UUID);
    expect(created.isCompensationDefined).toBe(false);

    deps.repository.findEmployeeByCode.mockResolvedValue(created);
    await expect(
      createEmployee(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: COMPANY_UUID,
          departmentUuid: DEPARTMENT_UUID,
          employeeCode: "EMP-001",
          fullName: "Duplicate",
          hireDate: new Date("2027-03-01T00:00:00.000Z"),
        },
        deps,
      ),
    ).rejects.toThrow(EmployeeCodeAlreadyExistsError);
  });

  it("sets compensation structure (EMP-002) and rejects non-positive baseSalary", async () => {
    const deps = createPayrollDeps();
    deps.repository.findEmployeeByUuid.mockResolvedValue(buildEmployee());
    deps.repository.updateEmployee.mockImplementation(async (_t, _u, props) =>
      buildEmployee({
        currencyUuid: props.currencyUuid ?? null,
        baseSalary: props.baseSalary ?? null,
        allowancesTotal: props.allowancesTotal ?? "0.0000",
        deductionsTotal: props.deductionsTotal ?? "0.0000",
        compensationEffectiveDate: props.compensationEffectiveDate ?? null,
      }),
    );

    await expect(
      updateEmployeeCompensation(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          employeeUuid: EMPLOYEE_UUID,
          currencyUuid: CURRENCY_UUID,
          baseSalary: "0",
          compensationEffectiveDate: new Date("2027-03-01T00:00:00.000Z"),
        },
        deps,
      ),
    ).rejects.toThrow(EmployeeValidationError);

    const updated = await updateEmployeeCompensation(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        employeeUuid: EMPLOYEE_UUID,
        currencyUuid: CURRENCY_UUID,
        baseSalary: "8500",
        allowancesTotal: "1500",
        deductionsTotal: "500",
        compensationEffectiveDate: new Date("2027-03-01T00:00:00.000Z"),
      },
      deps,
    );
    expect(updated.baseSalary).toBe("8500.0000");
    expect(updated.allowancesTotal).toBe("1500.0000");
    expect(updated.deductionsTotal).toBe("500.0000");
    expect(updated.isCompensationDefined).toBe(true);
  });

  it("walks lifecycle ON_PROBATION -> ACTIVE -> ON_LEAVE -> ACTIVE -> TERMINATED (EMP-003)", async () => {
    const deps = createPayrollDeps();
    deps.repository.updateEmployee.mockImplementation(async (_t, _u, props) =>
      buildEmployee({
        status: props.status ?? EmployeeStatus.Active,
        userUuid: props.userUuid ?? null,
        terminationReason: props.terminationReason ?? null,
      }),
    );

    deps.repository.findEmployeeByUuid.mockResolvedValue(buildEmployee({ status: EmployeeStatus.OnProbation }));
    expect((await confirmEmployee({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, employeeUuid: EMPLOYEE_UUID }, deps)).status).toBe(
      EmployeeStatus.Active,
    );
    await expect(
      placeEmployeeOnLeave({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, employeeUuid: EMPLOYEE_UUID }, deps),
    ).rejects.toThrow(InvalidEmployeeStatusTransitionError);

    deps.repository.findEmployeeByUuid.mockResolvedValue(buildEmployee({ status: EmployeeStatus.Active }));
    expect((await placeEmployeeOnLeave({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, employeeUuid: EMPLOYEE_UUID }, deps)).status).toBe(
      EmployeeStatus.OnLeave,
    );

    deps.repository.findEmployeeByUuid.mockResolvedValue(buildEmployee({ status: EmployeeStatus.OnLeave }));
    expect((await returnEmployeeFromLeave({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, employeeUuid: EMPLOYEE_UUID }, deps)).status).toBe(
      EmployeeStatus.Active,
    );

    const linked = await linkEmployeeUser(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, employeeUuid: EMPLOYEE_UUID, linkedUserUuid: LINKED_USER_UUID },
      deps,
    );
    expect(linked.userUuid).toBe(LINKED_USER_UUID);

    const terminated = await terminateEmployee(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, employeeUuid: EMPLOYEE_UUID, reason: "Resignation" },
      deps,
    );
    expect(terminated.status).toBe(EmployeeStatus.Terminated);

    deps.repository.findEmployeeByUuid.mockResolvedValue(terminated);
    await expect(
      updateEmployee({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, employeeUuid: EMPLOYEE_UUID, fullName: "Edit" }, deps),
    ).rejects.toThrow(EmployeeImmutableError);

    deps.repository.findEmployeeByUuid.mockResolvedValue(null);
    await expect(
      getEmployee({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, employeeUuid: "missing" }, deps),
    ).rejects.toThrow(EmployeeNotFoundError);

    const noPerm = createPayrollDeps([]);
    await expect(
      listEmployeesByCompany({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: COMPANY_UUID }, noPerm),
    ).rejects.toThrow(PermissionDeniedError);
  });
});

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateEmployeeDto,
  EmployeeResponseDto,
  EmployeeStatus,
  LinkEmployeeUserDto,
  TerminateEmployeeDto,
  UpdateEmployeeCompensationDto,
  UpdateEmployeeDto,
} from "@ledgerone/shared-types";
import * as payrollService from "@/services/payroll.service";
import type { ApiError } from "@/services/api-client";

export function useEmployeesByCompany(companyUuid: string | null, status?: EmployeeStatus) {
  return useQuery<EmployeeResponseDto[], ApiError>({
    queryKey: ["payroll", "employees", companyUuid, status ?? "all"],
    queryFn: () => payrollService.listEmployeesByCompany(companyUuid!, status),
    enabled: Boolean(companyUuid),
  });
}

export function useEmployee(employeeUuid: string) {
  return useQuery<EmployeeResponseDto, ApiError>({
    queryKey: ["payroll", "employee", employeeUuid],
    queryFn: () => payrollService.getEmployee(employeeUuid),
    enabled: Boolean(employeeUuid),
  });
}

export function useCreateEmployee(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<EmployeeResponseDto, ApiError, CreateEmployeeDto>({
    mutationFn: (payload) => payrollService.createEmployee(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "employees", companyUuid] });
    },
  });
}

export function useUpdateEmployee(companyUuid: string, employeeUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<EmployeeResponseDto, ApiError, UpdateEmployeeDto>({
    mutationFn: (payload) => payrollService.updateEmployee(employeeUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "employee", employeeUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "employees", companyUuid] });
    },
  });
}

export function useUpdateEmployeeCompensation(companyUuid: string, employeeUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<EmployeeResponseDto, ApiError, UpdateEmployeeCompensationDto>({
    mutationFn: (payload) => payrollService.updateEmployeeCompensation(employeeUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "employee", employeeUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "employees", companyUuid] });
    },
  });
}

export function useLinkEmployeeUser(companyUuid: string, employeeUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<EmployeeResponseDto, ApiError, LinkEmployeeUserDto>({
    mutationFn: (payload) => payrollService.linkEmployeeUser(employeeUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "employee", employeeUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "employees", companyUuid] });
    },
  });
}

export function useConfirmEmployee(companyUuid: string, employeeUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<EmployeeResponseDto, ApiError, void>({
    mutationFn: () => payrollService.confirmEmployee(employeeUuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "employee", employeeUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "employees", companyUuid] });
    },
  });
}

export function usePlaceEmployeeOnLeave(companyUuid: string, employeeUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<EmployeeResponseDto, ApiError, void>({
    mutationFn: () => payrollService.placeEmployeeOnLeave(employeeUuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "employee", employeeUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "employees", companyUuid] });
    },
  });
}

export function useReturnEmployeeFromLeave(companyUuid: string, employeeUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<EmployeeResponseDto, ApiError, void>({
    mutationFn: () => payrollService.returnEmployeeFromLeave(employeeUuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "employee", employeeUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "employees", companyUuid] });
    },
  });
}

export function useTerminateEmployee(companyUuid: string, employeeUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<EmployeeResponseDto, ApiError, TerminateEmployeeDto>({
    mutationFn: (payload) => payrollService.terminateEmployee(employeeUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "employee", employeeUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "employees", companyUuid] });
    },
  });
}

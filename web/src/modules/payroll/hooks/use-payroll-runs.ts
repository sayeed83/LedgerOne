"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreatePayrollRunDto,
  CreateSalaryStructureDto,
  PayrollRunResponseDto,
  PayrollRunStatus,
  PayslipResponseDto,
  PostPayrollRunDto,
  SalaryStructureResponseDto,
} from "@ledgerone/shared-types";
import * as payrollService from "@/services/payroll.service";
import type { ApiError } from "@/services/api-client";

export function useSalaryStructuresByCompany(companyUuid: string | null, employeeUuid?: string) {
  return useQuery<SalaryStructureResponseDto[], ApiError>({
    queryKey: ["payroll", "salaries", companyUuid, employeeUuid ?? "all"],
    queryFn: () => payrollService.listSalaryStructuresByCompany(companyUuid!, employeeUuid),
    enabled: Boolean(companyUuid),
  });
}

export function useCreateSalaryStructure(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<SalaryStructureResponseDto, ApiError, CreateSalaryStructureDto>({
    mutationFn: (payload) => payrollService.createSalaryStructure(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "salaries", companyUuid] });
    },
  });
}

export function usePayrollRunsByCompany(companyUuid: string | null, status?: PayrollRunStatus) {
  return useQuery<PayrollRunResponseDto[], ApiError>({
    queryKey: ["payroll", "runs", companyUuid, status ?? "all"],
    queryFn: () => payrollService.listPayrollRunsByCompany(companyUuid!, status),
    enabled: Boolean(companyUuid),
  });
}

export function usePayrollRun(payrollRunUuid: string) {
  return useQuery<PayrollRunResponseDto, ApiError>({
    queryKey: ["payroll", "run", payrollRunUuid],
    queryFn: () => payrollService.getPayrollRun(payrollRunUuid),
    enabled: Boolean(payrollRunUuid),
  });
}

export function useCreatePayrollRun(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PayrollRunResponseDto, ApiError, CreatePayrollRunDto>({
    mutationFn: (payload) => payrollService.createPayrollRun(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "runs", companyUuid] });
    },
  });
}

export function useCalculatePayrollRun(companyUuid: string, payrollRunUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PayrollRunResponseDto, ApiError, void>({
    mutationFn: () => payrollService.calculatePayrollRun(payrollRunUuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "run", payrollRunUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "runs", companyUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "payslips", companyUuid] });
    },
  });
}

export function useReviewPayrollRun(companyUuid: string, payrollRunUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PayrollRunResponseDto, ApiError, void>({
    mutationFn: () => payrollService.reviewPayrollRun(payrollRunUuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "run", payrollRunUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "runs", companyUuid] });
    },
  });
}

export function useApprovePayrollRun(companyUuid: string, payrollRunUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PayrollRunResponseDto, ApiError, void>({
    mutationFn: () => payrollService.approvePayrollRun(payrollRunUuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "run", payrollRunUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "runs", companyUuid] });
    },
  });
}

export function usePostPayrollRun(companyUuid: string, payrollRunUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PayrollRunResponseDto, ApiError, PostPayrollRunDto>({
    mutationFn: (payload) => payrollService.postPayrollRun(payrollRunUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "run", payrollRunUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "runs", companyUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "payslips", companyUuid] });
    },
  });
}

export function useDisbursePayrollRun(companyUuid: string, payrollRunUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PayrollRunResponseDto, ApiError, void>({
    mutationFn: () => payrollService.disbursePayrollRun(payrollRunUuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "run", payrollRunUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "runs", companyUuid] });
    },
  });
}

export function usePayslipsByCompany(
  companyUuid: string | null,
  payrollRunUuid?: string,
  employeeUuid?: string,
) {
  return useQuery<PayslipResponseDto[], ApiError>({
    queryKey: ["payroll", "payslips", companyUuid, payrollRunUuid ?? "all", employeeUuid ?? "all"],
    queryFn: () => payrollService.listPayslipsByCompany(companyUuid!, payrollRunUuid, employeeUuid),
    enabled: Boolean(companyUuid),
  });
}

export function usePayslip(payslipUuid: string) {
  return useQuery<PayslipResponseDto, ApiError>({
    queryKey: ["payroll", "payslip", payslipUuid],
    queryFn: () => payrollService.getPayslip(payslipUuid),
    enabled: Boolean(payslipUuid),
  });
}

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateLeaveRequestDto,
  LeaveBalanceResponseDto,
  LeaveRequestResponseDto,
  LeaveStatus,
  RejectLeaveRequestDto,
  SetLeaveBalanceDto,
} from "@ledgerone/shared-types";
import * as payrollService from "@/services/payroll.service";
import type { ApiError } from "@/services/api-client";

export function useLeaveBalancesByCompany(companyUuid: string | null, year?: number, employeeUuid?: string) {
  return useQuery<LeaveBalanceResponseDto[], ApiError>({
    queryKey: ["payroll", "leave-balances", companyUuid, year ?? "all", employeeUuid ?? "all"],
    queryFn: () => payrollService.listLeaveBalancesByCompany(companyUuid!, year, employeeUuid),
    enabled: Boolean(companyUuid),
  });
}

export function useSetLeaveBalance(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<LeaveBalanceResponseDto, ApiError, SetLeaveBalanceDto>({
    mutationFn: (payload) => payrollService.setLeaveBalance(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "leave-balances", companyUuid] });
    },
  });
}

export function useLeaveRequestsByCompany(companyUuid: string | null, status?: LeaveStatus, employeeUuid?: string) {
  return useQuery<LeaveRequestResponseDto[], ApiError>({
    queryKey: ["payroll", "leaves", companyUuid, status ?? "all", employeeUuid ?? "all"],
    queryFn: () => payrollService.listLeaveRequestsByCompany(companyUuid!, status, employeeUuid),
    enabled: Boolean(companyUuid),
  });
}

export function useLeaveRequest(leaveRequestUuid: string) {
  return useQuery<LeaveRequestResponseDto, ApiError>({
    queryKey: ["payroll", "leave", leaveRequestUuid],
    queryFn: () => payrollService.getLeaveRequest(leaveRequestUuid),
    enabled: Boolean(leaveRequestUuid),
  });
}

export function useCreateLeaveRequest(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<LeaveRequestResponseDto, ApiError, CreateLeaveRequestDto>({
    mutationFn: (payload) => payrollService.createLeaveRequest(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "leaves", companyUuid] });
    },
  });
}

export function useApproveLeaveRequest(companyUuid: string, leaveRequestUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<LeaveRequestResponseDto, ApiError, void>({
    mutationFn: () => payrollService.approveLeaveRequest(leaveRequestUuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "leave", leaveRequestUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "leaves", companyUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "leave-balances", companyUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "attendances", companyUuid] });
    },
  });
}

export function useRejectLeaveRequest(companyUuid: string, leaveRequestUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<LeaveRequestResponseDto, ApiError, RejectLeaveRequestDto>({
    mutationFn: (payload) => payrollService.rejectLeaveRequest(leaveRequestUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "leave", leaveRequestUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "leaves", companyUuid] });
    },
  });
}

export function useMarkLeaveTaken(companyUuid: string, leaveRequestUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<LeaveRequestResponseDto, ApiError, void>({
    mutationFn: () => payrollService.markLeaveTaken(leaveRequestUuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "leave", leaveRequestUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "leaves", companyUuid] });
    },
  });
}

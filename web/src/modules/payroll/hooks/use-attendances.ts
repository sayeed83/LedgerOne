"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AttendanceResponseDto,
  CreateAttendanceDto,
  ListAttendanceFilterDto,
  LockAttendancePeriodDto,
  UpdateAttendanceDto,
} from "@ledgerone/shared-types";
import * as payrollService from "@/services/payroll.service";
import type { ApiError } from "@/services/api-client";

export function useAttendancesByCompany(
  companyUuid: string | null,
  filter: ListAttendanceFilterDto = {},
) {
  return useQuery<AttendanceResponseDto[], ApiError>({
    queryKey: [
      "payroll",
      "attendances",
      companyUuid,
      filter.employeeUuid ?? "all",
      filter.fromDate ?? "all",
      filter.toDate ?? "all",
    ],
    queryFn: () => payrollService.listAttendancesByCompany(companyUuid!, filter),
    enabled: Boolean(companyUuid),
  });
}

export function useAttendance(attendanceUuid: string) {
  return useQuery<AttendanceResponseDto, ApiError>({
    queryKey: ["payroll", "attendance", attendanceUuid],
    queryFn: () => payrollService.getAttendance(attendanceUuid),
    enabled: Boolean(attendanceUuid),
  });
}

export function useCreateAttendance(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<AttendanceResponseDto, ApiError, CreateAttendanceDto>({
    mutationFn: (payload) => payrollService.createAttendance(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "attendances", companyUuid] });
    },
  });
}

export function useUpdateAttendance(companyUuid: string, attendanceUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<AttendanceResponseDto, ApiError, UpdateAttendanceDto>({
    mutationFn: (payload) => payrollService.updateAttendance(attendanceUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "attendance", attendanceUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "attendances", companyUuid] });
    },
  });
}

export function useLockAttendance(companyUuid: string, attendanceUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<AttendanceResponseDto, ApiError, void>({
    mutationFn: () => payrollService.lockAttendance(attendanceUuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "attendance", attendanceUuid] });
      void queryClient.invalidateQueries({ queryKey: ["payroll", "attendances", companyUuid] });
    },
  });
}

export function useLockAttendancePeriod(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<{ lockedCount: number }, ApiError, LockAttendancePeriodDto>({
    mutationFn: (payload) => payrollService.lockAttendancePeriod(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payroll", "attendances", companyUuid] });
    },
  });
}

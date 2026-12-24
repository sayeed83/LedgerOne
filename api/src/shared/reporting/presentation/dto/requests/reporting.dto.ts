import { z } from "zod";
import {
  DASHBOARD_WIDGET_KEYS,
  KpiCadence,
  KpiMetricKey,
  KpiUnit,
} from "../../../domain/enums/reporting.enums";

const decimalString = z
  .string()
  .trim()
  .regex(/^-?\d+(\.\d{1,4})?$/, "Must be a numeric string with up to 4 decimal places.");

export const companyQuerySchema = z.object({
  companyUuid: z.string().uuid(),
});

export const dashboardUuidParamSchema = z.object({
  dashboardUuid: z.string().uuid(),
});

export const kpiUuidParamSchema = z.object({
  kpiUuid: z.string().uuid(),
});

export const createDashboardRequestSchema = z.object({
  companyUuid: z.string().uuid(),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(255).nullable().optional(),
  roleName: z.string().trim().min(1).max(80),
  isDefault: z.boolean().optional(),
  widgets: z.array(z.enum(DASHBOARD_WIDGET_KEYS)).min(1),
});

export const updateDashboardRequestSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(255).nullable().optional(),
  roleName: z.string().trim().min(1).max(80).optional(),
  isDefault: z.boolean().optional(),
  widgets: z.array(z.enum(DASHBOARD_WIDGET_KEYS)).min(1).optional(),
});

export const createKpiRequestSchema = z.object({
  companyUuid: z.string().uuid(),
  code: z.string().trim().min(1).max(50),
  name: z.string().trim().min(1).max(120),
  formulaDescription: z.string().trim().min(1).max(500),
  metricKey: z.nativeEnum(KpiMetricKey),
  unit: z.nativeEnum(KpiUnit),
  targetValue: decimalString.nullable().optional(),
  cadence: z.nativeEnum(KpiCadence).optional(),
  isActive: z.boolean().optional(),
});

export const updateKpiRequestSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  formulaDescription: z.string().trim().min(1).max(500).optional(),
  targetValue: decimalString.nullable().optional(),
  cadence: z.nativeEnum(KpiCadence).optional(),
  isActive: z.boolean().optional(),
});

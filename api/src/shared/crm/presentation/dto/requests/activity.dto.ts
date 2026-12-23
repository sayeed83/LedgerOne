import { z } from "zod";
import { ActivityStatus, ActivityType } from "../../../business/crm-types";

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

export const activityUuidParamSchema = z.object({
  activityUuid: z.string().uuid(),
});

export const listActivitiesQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  status: z.nativeEnum(ActivityStatus).optional(),
  leadUuid: z.string().uuid().optional(),
  opportunityUuid: z.string().uuid().optional(),
  crmCustomerUuid: z.string().uuid().optional(),
});

export const createActivityRequestSchema = z.object({
  companyUuid: z.string().uuid(),
  leadUuid: z.string().uuid().nullable().optional(),
  opportunityUuid: z.string().uuid().nullable().optional(),
  crmCustomerUuid: z.string().uuid().nullable().optional(),
  activityType: z.nativeEnum(ActivityType),
  subject: z.string().trim().min(1).max(150),
  activityDate: calendarDateSchema,
  assignedUserUuid: z.string().uuid(),
  notes: z.string().nullable().optional(),
});

export const updateActivityRequestSchema = z.object({
  activityType: z.nativeEnum(ActivityType).optional(),
  subject: z.string().trim().min(1).max(150).optional(),
  activityDate: calendarDateSchema.optional(),
  assignedUserUuid: z.string().uuid().optional(),
  notes: z.string().nullable().optional(),
});

export const completeActivityRequestSchema = z.object({
  outcome: z.string().trim().max(255).nullable().optional(),
  notes: z.string().nullable().optional(),
});

export const cancelActivityRequestSchema = z.object({
  notes: z.string().nullable().optional(),
});

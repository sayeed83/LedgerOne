import { OpportunityLossReason } from "../enums/opportunity-loss-reason.enum";
import { OpportunityStage } from "../enums/opportunity-stage.enum";

/** Domain entity for a CRM Opportunity (00_BUSINESS_RULES.md Ch.72, ADR-033). */
export class Opportunity {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly leadId: bigint | null,
    public readonly crmCustomerUuid: string | null,
    public readonly title: string,
    public readonly currencyUuid: string,
    public readonly stage: OpportunityStage,
    public readonly estimatedValue: string,
    public readonly probabilityPercent: string,
    public readonly weightedValue: string,
    public readonly expectedCloseDate: Date,
    public readonly lossReason: OpportunityLossReason | null,
    public readonly lossNotes: string | null,
    public readonly salesQuotationUuid: string | null,
    public readonly salesOrderUuid: string | null,
    public readonly closedAt: Date | null,
    public readonly ownerUserUuid: string | null,
    public readonly notes: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateOpportunityProps {
  companyUuid: string;
  leadId?: bigint | null;
  crmCustomerUuid?: string | null;
  title: string;
  currencyUuid: string;
  stage?: OpportunityStage;
  estimatedValue: string;
  probabilityPercent: string;
  weightedValue: string;
  expectedCloseDate: Date;
  ownerUserUuid?: string | null;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdateOpportunityProps {
  title?: string;
  crmCustomerUuid?: string | null;
  stage?: OpportunityStage;
  estimatedValue?: string;
  probabilityPercent?: string;
  weightedValue?: string;
  expectedCloseDate?: Date;
  lossReason?: OpportunityLossReason | null;
  lossNotes?: string | null;
  salesQuotationUuid?: string | null;
  salesOrderUuid?: string | null;
  closedAt?: Date | null;
  ownerUserUuid?: string | null;
  notes?: string | null;
  updatedBy?: bigint | null;
}

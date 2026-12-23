// Mirrors api/src/shared/accounting/presentation/controllers/v1/get-gst-summary.controller.ts (Ch.66, ADR-029).

export interface GstSummaryQueryDto {
  companyUuid: string;
  fiscalPeriodUuid: string;
  taxPayableAccountUuid: string;
  taxInputAccountUuid: string;
}

export interface GstSummaryResponseDto {
  companyUuid: string;
  fiscalPeriodUuid: string;
  periodStartDate: string;
  periodEndDate: string;
  periodStatus: string;
  taxPayableAccountUuid: string;
  taxPayableAccountCode: string;
  taxPayableAccountName: string;
  taxInputAccountUuid: string;
  taxInputAccountCode: string;
  taxInputAccountName: string;
  outputTax: string;
  inputTaxCredit: string;
  netTaxPayable: string;
}

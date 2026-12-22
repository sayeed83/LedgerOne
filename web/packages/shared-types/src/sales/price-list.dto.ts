// Mirrors api/src/shared/sales/presentation/dto/ for Chapter 46 — Price List.

export interface PriceListResponseDto {
  uuid: string;
  companyUuid: string;
  name: string;
  currencyUuid: string;
  createdAt: string;
  updatedAt: string;
}

export interface PriceListLineResponseDto {
  uuid: string;
  productUuid: string;
  price: string;
  minimumQuantity: string;
  effectiveStartDate: string;
  effectiveEndDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePriceListRequestDto {
  companyUuid: string;
  name: string;
  currencyUuid: string;
}

export interface UpdatePriceListRequestDto {
  name?: string;
  currencyUuid?: string;
}

export interface AssignCustomerPriceListRequestDto {
  priceListUuid: string | null;
}

export interface AddPriceListLineRequestDto {
  productUuid: string;
  price: string;
  minimumQuantity: string;
  effectiveStartDate: string;
  effectiveEndDate?: string | null;
}

export interface UpdatePriceListLineRequestDto {
  productUuid?: string;
  price?: string;
  minimumQuantity?: string;
  effectiveStartDate?: string;
  effectiveEndDate?: string | null;
}

export interface SetPriceListLineEndDateRequestDto {
  effectiveEndDate: string | null;
}

export interface ReplacePriceListLinePriceRequestDto {
  price: string;
  effectiveStartDate: string;
  effectiveEndDate?: string | null;
}

export interface ReplacePriceListLinePriceResponseDto {
  endedLine: PriceListLineResponseDto;
  replacementLine: PriceListLineResponseDto;
}

export interface ResolvePriceListPriceQueryDto {
  productUuid: string;
  quantity: string;
  transactionDate: string;
}

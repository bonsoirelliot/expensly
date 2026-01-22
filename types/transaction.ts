export type PlaceInfo = {
  country?: string;
  city?: string;
  merchant_name?: string;
  latitude?: number;
  longitude?: number;
  formatted_address?: string;
  address_components?: {
    country?: string;
    region?: string;
    city?: string;
  };
  place_type?: string;
  precision?: string;
  organization_name?: string;
  business_categories?: string | null;
  business_description?: string | null;
};

export type AmountData = {
  source?: string;
  parsedValue: number;
};

export type Transaction = {
  id: string; // hash
  date: string; // ISO YYYY-MM-DD
  time?: string | null;
  amount: number | AmountData; // negative = expense, positive = income
  currency: string; // default RUB
  description: string;
  merchant?: string;
  category?: string;
  mcc?: string;
  account?: string | null; // card/account identifier
  sourceFile?: string;
  source_file?: string; // альтернативное название из API
  place_info?: PlaceInfo | null;
};
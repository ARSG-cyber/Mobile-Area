export type SupportedCurrency = 'PKR' | 'USD' | 'GBP' | 'AED' | 'SAR' | 'EUR' | 'INR';

export type PriceCategory =
  | 'OFFICIAL_RETAIL'
  | 'REGIONAL_RETAIL'
  | 'ESTIMATED_MARKET'
  | 'VERIFIED_MARKET';

export type VerificationStatus = 'VERIFIED' | 'ESTIMATED' | 'DEMONSTRATION' | 'UNVERIFIED';

export interface Country {
  id: string;
  name: string;
  code: string;
  currencyCode: SupportedCurrency;
  flagEmoji: string | null;
  region: string | null;
  states?: StateItem[];
  _count?: { states: number; cities: number };
}

export interface StateItem {
  id: string;
  countryId: string;
  name: string;
  code: string | null;
  cities?: City[];
}

export interface City {
  id: string;
  stateId: string;
  countryId: string;
  name: string;
  isPopular: boolean;
  state?: { id: string; name: string };
  country?: Country;
  markets?: MobileMarket[];
  _count?: { markets: number };
}

export interface MobileShop {
  id: string;
  marketId: string;
  name: string;
  floorOrUnit: string | null;
  publicAddress: string | null;
  category: string;
  dataSourceName: string;
  isVerifiedPublicListing: boolean;
}

export interface MobileMarket {
  id: string;
  cityId: string;
  name: string;
  slug: string;
  address: string | null;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  establishedInfo: string | null;
  isPopular: boolean;
  city?: City;
  shops?: MobileShop[];
  marketPrices?: FormattedMarketPrice[];
  _count?: { shops: number; marketPrices: number };
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  countryOfOrigin: string;
  foundedYear: number | null;
  description: string;
  history: string;
  popularSeries: string[];
  websiteUrl: string | null;
  isPopular: boolean;
  _count?: { smartphones: number };
  smartphones?: Smartphone[];
}

export interface SmartphoneSpecification {
  id?: string;
  operatingSystem: string | null;
  networkTechnology: string | null;
  simInfo: string | null;
  screenSize: string | null;
  displayTechnology: string | null;
  resolution: string | null;
  refreshRate: string | null;
  screenProtection: string | null;
  processor: string | null;
  chipset: string | null;
  cpu: string | null;
  gpu: string | null;
  ram: string | null;
  storage: string | null;
  expandableStorage: string | null;
  mainCamera: string | null;
  ultraWideCamera: string | null;
  telephotoCamera: string | null;
  frontCamera: string | null;
  videoRecording: string | null;
  batteryCapacity: string | null;
  chargingSpeed: string | null;
  wirelessCharging: string | null;
  fingerprint: string | null;
  faceUnlock: string | null;
  waterResistance: string | null;
  connectivity: string | null;
  dimensions: string | null;
  weight: string | null;
  colours: string | null;
}

export interface ProductImage {
  id: string;
  imageUrl: string;
  altText: string | null;
  colorName: string | null;
  isPrimary: boolean;
  sortOrder: number;
}

export interface DataSourceInfo {
  id: string;
  name: string;
  slug: string;
  isDemonstration: boolean;
  providerType?: string;
  isActive?: boolean;
  lastSyncedAt?: string | null;
  lastStatus?: string | null;
}

export interface FormattedMarketPrice {
  id: string;
  smartphoneId: string;
  marketId: string;
  variantLabel: string;
  nativeCurrency: string;
  nativePriceAmount: number;
  previousNativePriceAmount: number | null;
  nativePriceDifference: number | null;
  percentageChange: number | null;
  displayCurrency: string;
  displayPriceAmount: number;
  previousDisplayPriceAmount: number | null;
  isConverted: boolean;
  exchangeRateUsed: number | null;
  rateSource: string | null;
  isLiveExchangeRate: boolean;
  priceCategory: PriceCategory;
  verificationStatus: VerificationStatus;
  collectedAt: string;
  smartphone?: Smartphone;
  market?: MobileMarket;
  dataSource?: DataSourceInfo;
}

export interface Smartphone {
  id: string;
  brandId: string;
  model: string;
  slug: string;
  releaseDate: string | null;
  releaseYear: number | null;
  availability: string;
  isTrending: boolean;
  isLatestLaunch: boolean;
  primaryImageUrl: string | null;
  summary: string | null;
  brand?: Brand;
  specifications?: SmartphoneSpecification | null;
  images?: ProductImage[];
  startingPrice?: FormattedMarketPrice | null;
  marketPrices?: FormattedMarketPrice[];
  selectedMarketPrices?: FormattedMarketPrice[];
  selectedMarketPrice?: FormattedMarketPrice | null;
}

export interface UserPreferences {
  id: string;
  preferredCurrency: SupportedCurrency;
  preferredCountryId: string | null;
  preferredStateId: string | null;
  preferredCityId: string | null;
  preferredMarketId: string | null;
  theme: string;
  preferredCountry?: Country | null;
  preferredState?: StateItem | null;
  preferredCity?: City | null;
  preferredMarket?: MobileMarket | null;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: 'USER' | 'ADMIN';
  preferences?: UserPreferences | null;
}

export interface FavoriteItem {
  id: string;
  smartphoneId: string | null;
  marketId: string | null;
  createdAt: string;
  smartphone?: Smartphone | null;
  market?: MobileMarket | null;
}

export interface MarketInsights {
  biggestDrops: FormattedMarketPrice[];
  biggestIncreases: FormattedMarketPrice[];
  stablePrices: FormattedMarketPrice[];
  recentlyUpdated: FormattedMarketPrice[];
  lastSuccessfulUpdateAt: string | null;
}

export interface TrendSeriesMeta {
  key: string;
  marketId: string;
  marketName: string;
  cityName: string;
  countryName: string;
  nativeCurrency: string;
  displayCurrency: string;
  isConverted: boolean;
  firstPrice: number | null;
  currentPrice: number | null;
  changePercent: number;
}

export interface PriceTrendResponse {
  smartphone: Smartphone | null;
  range: '7d' | '30d' | '3m' | '6m' | '1y';
  seriesMeta: TrendSeriesMeta[];
  points: Array<Record<string, string | number>>;
}

export interface SearchResults {
  query: string;
  smartphones: Smartphone[];
  brands: Brand[];
  markets: MobileMarket[];
  cities: City[];
  countries: Country[];
}

export interface RealTimePriceEvent {
  marketPriceId: string;
  smartphoneId: string;
  smartphoneSlug: string;
  model: string;
  brandName: string;
  marketId: string;
  marketName: string;
  cityName: string;
  countryName: string;
  variantLabel: string;
  currency: string;
  priceAmount: number;
  previousPriceAmount: number | null;
  priceDifference: number | null;
  percentageChange: number | null;
  priceCategory: PriceCategory;
  verificationStatus: VerificationStatus;
  dataSourceName: string;
  collectedAt: string;
}

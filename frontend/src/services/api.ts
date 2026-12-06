import axios from 'axios';
import type {
  Brand,
  City,
  Country,
  FavoriteItem,
  FormattedMarketPrice,
  MarketInsights,
  MobileMarket,
  PriceTrendResponse,
  SearchResults,
  Smartphone,
  StateItem,
  SupportedCurrency,
  UserPreferences,
  UserProfile,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('ma_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const brandsApi = {
  list: async (params?: { popular?: boolean; search?: string }) => {
    const res = await apiClient.get<ApiResponse<Brand[]>>('/brands', { params });
    return res.data.data;
  },
  get: async (idOrSlug: string, params?: { marketId?: string; currency?: string }) => {
    const res = await apiClient.get<ApiResponse<Brand>>(`/brands/${idOrSlug}`, { params });
    return res.data.data;
  },
};

export const smartphonesApi = {
  list: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    brand?: string;
    trending?: boolean;
    latest?: boolean;
    availability?: string;
    marketId?: string;
    currency?: string;
    sort?: string;
  }) => {
    const res = await apiClient.get<ApiResponse<Smartphone[]>>('/smartphones', { params });
    return res.data;
  },
  get: async (idOrSlug: string, params?: { marketId?: string; currency?: string }) => {
    const res = await apiClient.get<ApiResponse<Smartphone>>(`/smartphones/${idOrSlug}`, { params });
    return res.data.data;
  },
};

export const marketsApi = {
  countries: async (search?: string) => {
    const res = await apiClient.get<ApiResponse<Country[]>>('/countries', { params: { search } });
    return res.data.data;
  },
  states: async (countryId?: string) => {
    const res = await apiClient.get<ApiResponse<StateItem[]>>('/states', { params: { countryId } });
    return res.data.data;
  },
  cities: async (params?: { countryId?: string; stateId?: string; search?: string }) => {
    const res = await apiClient.get<ApiResponse<City[]>>('/cities', { params });
    return res.data.data;
  },
  list: async (params?: {
    countryId?: string;
    stateId?: string;
    cityId?: string;
    popular?: boolean;
    search?: string;
  }) => {
    const res = await apiClient.get<ApiResponse<MobileMarket[]>>('/markets', { params });
    return res.data.data;
  },
  get: async (idOrSlug: string, params?: { currency?: string }) => {
    const res = await apiClient.get<ApiResponse<MobileMarket>>(`/markets/${idOrSlug}`, { params });
    return res.data.data;
  },
};

export const pricesApi = {
  list: async (params?: {
    smartphoneId?: string;
    marketId?: string;
    cityId?: string;
    countryId?: string;
    category?: string;
    currency?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get<ApiResponse<FormattedMarketPrice[]>>('/prices', { params });
    return res.data;
  },
  insights: async (params?: { marketId?: string; currency?: string }) => {
    const res = await apiClient.get<ApiResponse<MarketInsights>>('/prices/drops', { params });
    return res.data.data;
  },
  trends: async (params?: {
    smartphoneId?: string;
    marketId?: string;
    compareMarketIds?: string;
    range?: '7d' | '30d' | '3m' | '6m' | '1y';
    currency?: string;
  }) => {
    const res = await apiClient.get<ApiResponse<PriceTrendResponse>>('/prices/trends', { params });
    return res.data.data;
  },
  currencies: async () => {
    const res = await apiClient.get<
      ApiResponse<{
        supported: SupportedCurrency[];
        rates: Record<string, { rate: number; sourceName: string; isLiveApi: boolean; updatedAt: string }>;
      }>
    >('/prices/currencies');
    return res.data.data;
  },
};

export const compareApi = {
  compare: async (params: { ids: string[]; marketId?: string; currency?: string }) => {
    const res = await apiClient.get<
      ApiResponse<{ smartphones: Smartphone[]; differences: Record<string, boolean> }>
    >('/compare', {
      params: {
        ids: params.ids.join(','),
        marketId: params.marketId,
        currency: params.currency,
      },
    });
    return res.data.data;
  },
};

export const searchApi = {
  search: async (q: string, autocomplete = false) => {
    const res = await apiClient.get<ApiResponse<SearchResults>>('/search', {
      params: { q, autocomplete: autocomplete ? 'true' : undefined },
    });
    return res.data.data;
  },
};

export const authApi = {
  register: async (payload: { fullName: string; email: string; password: string }) => {
    const res = await apiClient.post<ApiResponse<{ token: string; user: UserProfile }>>('/auth/register', payload);
    return res.data.data;
  },
  login: async (payload: { email: string; password: string }) => {
    const res = await apiClient.post<ApiResponse<{ token: string; user: UserProfile }>>('/auth/login', payload);
    return res.data.data;
  },
  me: async () => {
    const res = await apiClient.get<ApiResponse<UserProfile>>('/auth/me');
    return res.data.data;
  },
};

export const userApi = {
  getPreferences: async () => {
    const res = await apiClient.get<ApiResponse<UserPreferences>>('/user/preferences');
    return res.data.data;
  },
  updatePreferences: async (payload: Partial<UserPreferences>) => {
    const res = await apiClient.put<ApiResponse<UserPreferences>>('/user/preferences', payload);
    return res.data.data;
  },
  getFavorites: async () => {
    const res = await apiClient.get<ApiResponse<FavoriteItem[]>>('/user/favorites');
    return res.data.data;
  },
  toggleFavorite: async (payload: { smartphoneId?: string; marketId?: string }) => {
    const res = await apiClient.post<ApiResponse<{ action: 'added' | 'removed' }>>('/user/favorites', payload);
    return res.data.data;
  },
};

export const adminApi = {
  overview: async () => {
    const res = await apiClient.get('/admin/overview');
    return res.data.data;
  },
  upsertPrice: async (payload: {
    smartphoneId: string;
    marketId: string;
    dataSourceId: string;
    currency: SupportedCurrency;
    variantLabel: string;
    priceAmount: number;
    priceCategory: string;
    verificationStatus: string;
  }) => {
    const res = await apiClient.post('/admin/prices', payload);
    return res.data.data;
  },
  createBrand: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post('/admin/brands', payload);
    return res.data.data;
  },
  createSmartphone: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post('/admin/smartphones', payload);
    return res.data.data;
  },
  updateSmartphone: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.put(`/admin/smartphones/${id}`, payload);
    return res.data.data;
  },
  createCountry: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post('/admin/countries', payload);
    return res.data.data;
  },
  createState: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post('/admin/states', payload);
    return res.data.data;
  },
  createCity: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post('/admin/cities', payload);
    return res.data.data;
  },
  createMarket: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post('/admin/markets', payload);
    return res.data.data;
  },
  createShop: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post('/admin/shops', payload);
    return res.data.data;
  },
  createDataSource: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post('/admin/data-sources', payload);
    return res.data.data;
  },
  syncProvider: async (slug: string) => {
    const res = await apiClient.post(`/admin/providers/${slug}/sync`);
    return res.data.data;
  },
  syncExchangeRates: async () => {
    const res = await apiClient.post('/admin/exchange-rates/sync');
    return res.data.data;
  },
};

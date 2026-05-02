/**
 * QueryClientManager - Manages TanStack Query v5 configuration and setup
 *
 * Implements Requirement 2.6: TanStack Query v5 for data fetching and caching
 */

import { QueryClient, QueryClientConfig } from '@tanstack/react-query';

export interface QueryClientOptions {
  defaultStaleTime?: number;
  defaultCacheTime?: number;
  retryAttempts?: number;
  retryDelay?: number;
  enableOffline?: boolean;
  enableDevtools?: boolean;
}

export class QueryClientManager {
  private static instance: QueryClientManager;
  private queryClient: QueryClient;
  private options: QueryClientOptions;

  private constructor(options: QueryClientOptions = {}) {
    this.options = {
      defaultStaleTime: 5 * 60 * 1000, // 5 minutes
      defaultCacheTime: 10 * 60 * 1000, // 10 minutes
      retryAttempts: 3,
      retryDelay: 1000,
      enableOffline: true,
      enableDevtools: process.env.NODE_ENV === 'development',
      ...options,
    };

    this.queryClient = this.createQueryClient();
  }

  public static getInstance(options?: QueryClientOptions): QueryClientManager {
    if (!QueryClientManager.instance) {
      QueryClientManager.instance = new QueryClientManager(options);
    }
    return QueryClientManager.instance;
  }

  public getQueryClient(): QueryClient {
    return this.queryClient;
  }

  private createQueryClient(): QueryClient {
    const config: QueryClientConfig = {
      defaultOptions: {
        queries: {
          staleTime: this.options.defaultStaleTime!,
          gcTime: this.options.defaultCacheTime!,
          retry: this.options.retryAttempts!,
          retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
          refetchOnWindowFocus: false,
          refetchOnReconnect: this.options.enableOffline!,
          networkMode: this.options.enableOffline ? 'offlineFirst' : 'online',
        },
        mutations: {
          retry: 1,
          networkMode: this.options.enableOffline ? 'offlineFirst' : 'online',
        },
      },
    };

    return new QueryClient(config);
  }

  public updateOptions(newOptions: Partial<QueryClientOptions>): void {
    this.options = { ...this.options, ...newOptions };
    // Note: QueryClient doesn't support runtime config updates
    // This would require recreating the client in a real implementation
    console.log('QueryClient options updated:', this.options);
  }

  public clearCache(): void {
    this.queryClient.clear();
  }

  public invalidateQueries(queryKey?: readonly unknown[]): Promise<void> {
    if (queryKey) {
      return this.queryClient.invalidateQueries({ queryKey });
    }
    return this.queryClient.invalidateQueries();
  }

  public prefetchQuery<T>(
    queryKey: readonly unknown[],
    queryFn: () => Promise<T>,
    options?: { staleTime?: number }
  ): Promise<void> {
    return this.queryClient.prefetchQuery({
      queryKey,
      queryFn,
      staleTime: options?.staleTime || this.options.defaultStaleTime!,
    });
  }

  public getQueryData<T>(queryKey: readonly unknown[]): T | undefined {
    return this.queryClient.getQueryData<T>(queryKey);
  }

  public setQueryData<T>(queryKey: readonly unknown[], data: T): void {
    this.queryClient.setQueryData(queryKey, data);
  }

  public removeQueries(queryKey: readonly unknown[]): void {
    this.queryClient.removeQueries({ queryKey });
  }

  public getQueriesData<T>(
    queryKey: readonly unknown[]
  ): Array<[readonly unknown[], T | undefined]> {
    return this.queryClient.getQueriesData<T>({ queryKey });
  }

  public isFetching(queryKey?: readonly unknown[]): number {
    return this.queryClient.isFetching({ queryKey });
  }

  public isMutating(): number {
    return this.queryClient.isMutating();
  }
}

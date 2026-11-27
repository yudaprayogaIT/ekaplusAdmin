export type RewardsDataMode = "api" | "mock" | "mock-api";

export type DemoRecord = {
  id?: number | string;
  name?: string;
  status?: string;
  [key: string]: unknown;
};

export type DemoMeta = {
  schema_version: number;
  mode: string;
  as_of: string;
  timezone: string;
  default_gpid: number;
  default_bcid: number;
  currency: string;
};

export type RewardsDemoState = {
  meta: DemoMeta;
  [collection: string]: DemoMeta | DemoRecord[] | unknown;
};

export type RewardsListOptions = {
  page?: number;
  perPage?: number;
  search?: string;
  status?: string;
  filters?: Record<string, string | number | boolean | undefined>;
};

export type RewardsListResult<T extends DemoRecord = DemoRecord> = {
  rows: T[];
  total: number;
  page: number;
  perPage: number;
};

export type RewardsActionResult<T = DemoRecord> = {
  data: T;
  message: string;
};

export interface RewardsRepository {
  readonly mode: RewardsDataMode;
  getMeta(): Promise<DemoMeta | null>;
  list<T extends DemoRecord = DemoRecord>(
    resource: string,
    options?: RewardsListOptions,
  ): Promise<RewardsListResult<T>>;
  get<T extends DemoRecord = DemoRecord>(
    resource: string,
    id: string | number,
  ): Promise<T>;
  save<T extends DemoRecord = DemoRecord>(
    resource: string,
    payload: DemoRecord,
    id?: string | number,
  ): Promise<RewardsActionResult<T>>;
  remove(resource: string, id: string | number): Promise<RewardsActionResult>;
  action<T = DemoRecord>(
    resource: string,
    action: string,
    payload?: DemoRecord,
  ): Promise<RewardsActionResult<T>>;
  reset(): Promise<void>;
}


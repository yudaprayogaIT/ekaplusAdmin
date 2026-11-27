import { REWARDS_DATA_MODE } from "@/config/rewardsBenefits";
import type { RewardsRepository } from "@/types/rewardsBenefits";
import { ApiRewardsRepository } from "./apiRepository";
import { HttpDemoRewardsRepository } from "./httpDemoRepository";
import { MockRewardsRepository } from "./mockRepository";

let mockRepository: MockRewardsRepository | null = null;
let httpDemoRepository: HttpDemoRewardsRepository | null = null;

export function createRewardsRepository(token: string | null): RewardsRepository {
  if (REWARDS_DATA_MODE === "mock") {
    mockRepository ||= new MockRewardsRepository();
    return mockRepository;
  }
  if (REWARDS_DATA_MODE === "mock-api") {
    httpDemoRepository ||= new HttpDemoRewardsRepository();
    return httpDemoRepository;
  }
  if (!token) throw new Error("Sesi diperlukan untuk mengakses API Rewards & Benefits.");
  return new ApiRewardsRepository(token);
}


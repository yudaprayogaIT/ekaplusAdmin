// import type { NextConfig } from "next";

// const nextConfig: NextConfig = {
//   images: {
//     remotePatterns: [
//       {
//         protocol: "https",
//         hostname: "api-ekaplus.ekatunggal.com",
//         // port: "8000",
//         pathname: "/files/**",
//       },
//     ],
//     // remotePatterns: [
//     //   {
//     //     protocol: "http",
//     //     hostname: "192.168.101.214",
//     //     port: "8000",
//     //     pathname: "/files/**",
//     //   },
//     // ],
//   },
// };

// export default nextConfig;

import type { NextConfig } from "next";

const rewardsDataMode = process.env.NEXT_PUBLIC_REWARDS_DATA_MODE;
const useLocalRewardsMock =
  rewardsDataMode !== "api" && rewardsDataMode !== "mock-api";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  turbopack: {
    resolveAlias: {
      "@/mocks/rewards/rewards-demo.json":
        useLocalRewardsMock
          ? "./src/mocks/rewards/rewards-demo.json"
          : "./src/mocks/rewards/rewards-empty.json",
    },
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;

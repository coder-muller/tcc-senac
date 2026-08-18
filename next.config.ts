import type { NextConfig } from "next"

const dockerBuildCpus = process.env.NEXT_BUILD_CPUS

const nextConfig: NextConfig = {
  output: "standalone",
  devIndicators: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  ...(dockerBuildCpus
    ? {
        experimental: {
          cpus: Number(dockerBuildCpus),
          webpackBuildWorker: false,
          workerThreads: false,
        },
      }
    : {}),
}

export default nextConfig

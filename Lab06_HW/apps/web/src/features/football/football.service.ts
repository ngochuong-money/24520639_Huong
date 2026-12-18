import {
  footballDashboardSchema,
} from "@s3t/shared";

const BASE =
  import.meta.env.VITE_API_BASE_URL ||
  "/api/v2";

export async function getFootballDashboard(
  signal: AbortSignal,
) {
  const response = await fetch(
    `${BASE}/football/dashboard`,
    { signal },
  );

  if (!response.ok) {
    throw new Error(
      "Unable to load football dashboard",
    );
  }

  return footballDashboardSchema.parse(
    await response.json(),
  );
}

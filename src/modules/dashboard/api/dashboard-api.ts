import { apiRequest } from "@/lib/api/client";
import { DashboardVm } from "@/modules/dashboard/services/dashboard-service";

export async function fetchDashboardVm(): Promise<DashboardVm> {
  return apiRequest<DashboardVm>("/api/v1/dashboard");
}


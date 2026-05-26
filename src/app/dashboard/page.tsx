import { DashboardHome } from "@/components/dashboard/DashboardHome";
import { getDashboardVm } from "@/modules/dashboard/services/dashboard-service";

export default async function DashboardPage() {
  const vm = await getDashboardVm("test_user_a");

  return <DashboardHome vm={vm} />;
}


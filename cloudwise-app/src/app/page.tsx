import DashboardClient from "@/components/DashboardClient";
import { WORKLOAD_TEMPLATES } from "@/config/cloudwise.config";
import { estimateWorkload } from "@/lib/calculator";
import type { WorkloadInput } from "@/lib/types";

export default function HomePage() {
  const defaultTemplate = WORKLOAD_TEMPLATES["college-erp"];
  const initialWorkload: WorkloadInput = {
    users: defaultTemplate.users,
    storageGb: defaultTemplate.storageGb,
    dataOutGb: defaultTemplate.dataOutGb,
    osControlRequired: defaultTemplate.osControlRequired,
    dataOnCampus: defaultTemplate.dataOnCampus,
    trafficCurve: [...defaultTemplate.trafficCurve],
    template: defaultTemplate.id,
  };

  // Compute the initial estimate on the server so first paint is complete & fast
  const initialEstimate = estimateWorkload(initialWorkload);

  return (
    <DashboardClient
      initialWorkload={initialWorkload}
      initialEstimate={initialEstimate}
    />
  );
}

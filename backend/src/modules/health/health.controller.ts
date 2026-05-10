import { Controller, Get } from "@nestjs/common";
import { Public } from "@/common/decorators/public.decorator";
import { ObservabilityService } from "@/common/observability/observability.service";

@Controller("health")
export class HealthController {
  constructor(private readonly observability: ObservabilityService) {}

  @Public()
  @Get()
  getHealth() {
    return {
      data: {
        status: "ok",
        timestamp: new Date().toISOString()
      }
    };
  }

  @Public()
  @Get("metrics")
  getMetrics() {
    return {
      data: this.observability.getSnapshot()
    };
  }
}

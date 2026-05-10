import { Global, Module } from "@nestjs/common";
import { ObservabilityService } from "@/common/observability/observability.service";

@Global()
@Module({
  providers: [ObservabilityService],
  exports: [ObservabilityService]
})
export class ObservabilityModule {}

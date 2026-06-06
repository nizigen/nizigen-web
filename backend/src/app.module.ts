import { Module } from "@nestjs/common";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from "@nestjs/core";
import { HealthModule } from "./modules/health/health.module";
import { PrismaModule } from "./infra/prisma/prisma.module";
import { AuthGuard } from "./common/guards/auth.guard";
import { OwnerScopeGuard } from "./common/guards/owner-scope.guard";
import { HttpErrorFilter } from "./common/filters/http-error.filter";
import { AuditInterceptor } from "./common/interceptors/audit.interceptor";
import { TraceLogInterceptor } from "./common/interceptors/trace-log.interceptor";
import { ObservabilityModule } from "./common/observability/observability.module";
import { DashboardModule } from "./modules/dashboard/dashboard.module";
import { LibraryModule } from "./modules/library/library.module";
import { DetailModule } from "./modules/detail/detail.module";
import { DiscoverModule } from "./modules/discover/discover.module";
import { CalendarModule } from "./modules/calendar/calendar.module";
import { ComicModule } from "./modules/comic/comic.module";
import { MineModule } from "./modules/mine/mine.module";
import { SettingsModule } from "./modules/settings/settings.module";
import { CircleModule } from "./modules/circle/circle.module";
import { AlbumModule } from "./modules/album/album.module";
import { ShareModule } from "./modules/share/share.module";
import { CloudProviderModule } from "./modules/cloud-provider/provider.module";

@Module({
  imports: [
    PrismaModule,
    ObservabilityModule,
    HealthModule,
    DashboardModule,
    LibraryModule,
    DetailModule,
    DiscoverModule,
    CalendarModule,
    ComicModule,
    MineModule,
    SettingsModule,
    CircleModule,
    AlbumModule,
    ShareModule,
    CloudProviderModule
  ],
  providers: [
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: OwnerScopeGuard },
    { provide: APP_FILTER, useClass: HttpErrorFilter },
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TraceLogInterceptor }
  ]
})
export class AppModule {}

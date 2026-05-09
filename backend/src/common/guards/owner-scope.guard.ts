import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";

@Injectable()
export class OwnerScopeGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{
      currentUser?: { userId: string };
      params?: Record<string, string>;
      body?: Record<string, unknown>;
      query?: Record<string, string>;
      ownerScope?: { ownerUserId: string };
    }>();

    const currentUserId = req.currentUser?.userId;
    if (!currentUserId) {
      throw new ForbiddenException("FORBIDDEN_OWNER_SCOPE");
    }

    const ownerFromParams = req.params?.ownerUserId;
    const ownerFromBody = typeof req.body?.ownerUserId === "string" ? String(req.body.ownerUserId) : undefined;
    const ownerFromQuery = req.query?.ownerUserId;

    const candidate = ownerFromParams ?? ownerFromBody ?? ownerFromQuery ?? currentUserId;
    if (candidate !== currentUserId) {
      throw new ForbiddenException("FORBIDDEN_OWNER_SCOPE");
    }

    req.ownerScope = { ownerUserId: currentUserId };
    return true;
  }
}

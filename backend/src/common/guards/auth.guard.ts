import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{ headers: Record<string, string>; currentUser?: { userId: string } }>();
    const userId = req.headers["x-user-id"];

    if (!userId) {
      throw new UnauthorizedException("UNAUTHORIZED");
    }

    req.currentUser = { userId };
    return true;
  }
}

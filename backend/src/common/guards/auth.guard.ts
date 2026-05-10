import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { createHash } from "crypto";
import { IS_PUBLIC_KEY } from "@/common/decorators/public.decorator";

function normalizeUserId(input: string): string {
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (uuidPattern.test(input)) {
    return input;
  }

  const hash = createHash("md5").update(input).digest("hex");
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

export function normalizeUserIdForTest(input: string) {
  return normalizeUserId(input);
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    if (isPublic) {
      return true;
    }

    const req = context.switchToHttp().getRequest<{ headers: Record<string, string>; currentUser?: { userId: string } }>();
    const userId = req.headers["x-user-id"];

    if (!userId) {
      throw new UnauthorizedException("UNAUTHORIZED");
    }

    req.currentUser = { userId: normalizeUserId(userId) };
    return true;
  }
}

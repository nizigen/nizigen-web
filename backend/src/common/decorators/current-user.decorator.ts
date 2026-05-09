import { createParamDecorator, ExecutionContext } from "@nestjs/common";

export type CurrentUser = {
  userId: string;
};

export const CurrentUserCtx = createParamDecorator((_: unknown, ctx: ExecutionContext): CurrentUser => {
  const req = ctx.switchToHttp().getRequest<{ currentUser?: CurrentUser }>();
  return req.currentUser ?? { userId: "anonymous" };
});

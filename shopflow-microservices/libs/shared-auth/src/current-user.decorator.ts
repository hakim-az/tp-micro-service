import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface CurrentUserPayload { userId: string; email: string; role: 'CLIENT' | 'ADMIN'; }

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): CurrentUserPayload => ctx.switchToHttp().getRequest().user,
);

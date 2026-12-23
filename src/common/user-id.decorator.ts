import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

// TODO(auth): read the user id from the verified JWT. Anyone can fake this
// header, so do not deploy until that is done.
export const UserId = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<Request>().headers['x-user-id'],
);

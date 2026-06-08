import {
  Injectable,
  ExecutionContext,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  private readonly logger = new Logger(JwtAuthGuard.name);

  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    this.logger.debug('HTTP auth check started');
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      this.logger.debug('Route marked as public, skipping JWT auth');
      return true;
    }

    this.logger.debug('Route requires JWT auth');
    return super.canActivate(context);
  }

  getRequest(context: ExecutionContext) {
    this.logger.debug('Using HTTP request for JWT extraction');
    return context.switchToHttp().getRequest();
  }

  handleRequest(
    err: unknown,
    user: any,
    info: unknown,
    context: ExecutionContext,
  ) {
    const request = this.getRequest(context);
    const infoMessage =
      info instanceof Error ? info.message : (info as string | undefined);

    if (err || !user) {
      const message =
        infoMessage ??
        (err instanceof Error ? err.message : undefined) ??
        'Unauthorized';
      this.logger.warn(`JWT auth failed: ${message}`);
      throw new UnauthorizedException(message);
    }

    if (user && request && typeof request === 'object') {
      (request as Record<string, unknown>).user = user;
      this.logger.debug(`JWT auth success for userId=${user.userId ?? 'n/a'}`);
    }

    return user;
  }
}

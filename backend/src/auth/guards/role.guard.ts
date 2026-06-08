import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { USER_ROLE } from 'src/shared/enums';
import { ROLES_KEY } from '../decorators/roles.decorator';

type UserWithRole = {
  role?: USER_ROLE;
};

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<USER_ROLE[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest();

    const user = request?.user as UserWithRole | undefined;
    if (!user) {
      throw new UnauthorizedException('User information is missing in the request');
    }

    const hasRole = requiredRoles.includes(user.role as USER_ROLE);

    if (!hasRole) {
      throw new ForbiddenException('User does not have the required role');
    }

    return true;
  }
}

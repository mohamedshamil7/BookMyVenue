import { SetMetadata } from '@nestjs/common';
import { USER_ROLE } from 'src/shared/enums';

export const ROLES_KEY = 'role';
export const Roles = (...roles: [USER_ROLE, ...USER_ROLE[]]) =>
  SetMetadata(ROLES_KEY, roles);

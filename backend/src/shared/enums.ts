export const USER_ROLE = {
  ADMIN: 'ADMIN',
  MEMBER: 'MEMBER',
  OWNER: 'OWNER',
} as const;

export type USER_ROLE = (typeof USER_ROLE)[keyof typeof USER_ROLE];

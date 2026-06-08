import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthService } from '../auth.service';
import { TokenPayload } from '../token.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  private readonly logger = new Logger(JwtStrategy.name);

  constructor(private readonly authService: AuthService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_ACCESS_SECRET || 'access-secret-key',
    });
  }

  async validate(payload: TokenPayload) {
    this.logger.debug(`Validating JWT payload for userId=${payload.userId}`);
    const user = await this.authService.getById(payload.userId);

    if (!user) {
      this.logger.warn(`JWT validation failed for userId=${payload.userId}`);
      throw new UnauthorizedException('Invalid token: user not found');
    }

    this.logger.debug(`JWT validated for userId=${payload.userId}`);
    return {
      userId: payload.userId,
      role: payload.userRole,
    };
  }
}

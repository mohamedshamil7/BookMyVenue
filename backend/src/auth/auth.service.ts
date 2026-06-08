import {
	ConflictException,
	Injectable,
	UnauthorizedException,
} from '@nestjs/common';
import {
	timingSafeEqual,
	scryptSync,
} from 'node:crypto';
import { Prisma } from 'generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { CredentialService } from './credential.service';
import { TokenService } from './token.service';
import { SessionService } from './session.service';

type AuthUser = {
	identityId: string;
	email: string;
	role: string;
};

type AuthResult = {
	data: {
		user: AuthUser;
	};
	accessToken: string;
	refreshToken: string;
};

@Injectable()
export class AuthService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly credentialService: CredentialService,
		private readonly tokenService: TokenService,
		private readonly sessionService: SessionService,
	) {}

	async register(registerDto: RegisterDto): Promise<AuthResult> {
		const email = this.normalizeEmail(registerDto.email);

		try {
			return await this.prisma.$transaction(async (transaction) => {
				const identity = await transaction.identity.create({
					data: {
						email,
					},
				});

				await this.credentialService.createEmailPasswordCredential(
					identity.id,
					registerDto.password,
					transaction,
				);

				const tokens = await this.tokenService.generateTokens({
					userId: identity.id,
					email: identity.email,
					userRole: identity.role,
				});

				await this.sessionService.createSession(
					identity.id,
					tokens.refreshToken,
					transaction,
				);

				return {
					data: {
						user: {
							identityId: identity.id,
							email: identity.email,
							role: identity.role,
						},
					},
					...tokens,
				};
			});
		} catch (error) {
			if (this.isUniqueConstraintError(error)) {
				throw new ConflictException('Email is already registered');
			}

			throw error;
		}
	}

	async login(loginDto: LoginDto): Promise<AuthResult> {
		const email = this.normalizeEmail(loginDto.email);
		const identity = await this.prisma.identity.findUnique({
			where: { email },
			include: {
				credentials: {
					where: {
						provider: 'EMAIL_PASSWORD',
						isPrimary: true,
					},
					take: 1,
				},
			},
		});

		const credential = identity?.credentials[0];

		if (!identity || !credential?.passwordHash) {
			throw new UnauthorizedException('Invalid email or password');
		}

		if (!this.credentialService.verifySecret(loginDto.password, credential.passwordHash)) {
			throw new UnauthorizedException('Invalid email or password');
		}

		const tokens = await this.tokenService.generateTokens({
					userId: identity.id,
					email: identity.email,
					userRole: identity.role,
				});

        await this.sessionService.createSession(
					identity.id,
					tokens.refreshToken,
				);

		await this.prisma.identity.update({
			where: { id: identity.id },
			data: {
				lastLoginAt: new Date(),
			},
		});

		await this.prisma.authAuditLog.create({
			data: {
				identityId: identity.id,
				action: 'LOGIN',
				metadata: { email },
			},
		});

		return {
			data: {
				user: {
					identityId: identity.id,
					email: identity.email,
					role: identity.role,
				},
			},
			...tokens,
		};
	}

	async getById(id: string) {
		return this.prisma.identity.findUnique({
			where: { id },
		});
	}
	// async logout(refreshToken: string): Promise<{ success: true }> {
	// 	const session = await this.prisma.userSession.findFirst({
	// 		where: { refreshTokenHash: this.hashToken(refreshToken) },
	// 	});

	// 	if (!session || session.revokedAt) {
	// 		throw new UnauthorizedException('Invalid session');
	// 	}

	// 	await this.prisma.userSession.update({
	// 		where: { id: session.id },
	// 		data: {
	// 			revokedAt: new Date(),
	// 		},
	// 	});

	// 	await this.prisma.authAuditLog.create({
	// 		data: {
	// 			identityId: session.identityId,
	// 			action: 'LOGOUT',
	// 			metadata: { sessionId: session.id },
	// 		},
	// 	});

	// 	return { success: true };
	// }

	private normalizeEmail(email: string): string {
		return email.trim().toLowerCase();
	}

	private isUniqueConstraintError(error: unknown): boolean {
		return (
			error instanceof Prisma.PrismaClientKnownRequestError &&
			error.code === 'P2002'
		);
	}

}

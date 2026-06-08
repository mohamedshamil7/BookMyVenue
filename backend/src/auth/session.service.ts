import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CredentialService } from './credential.service';
import type { PrismaExecutor } from '../../prisma/prisma-executor.type';

@Injectable()
export class SessionService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly credentialService: CredentialService,
	) {}

	async createSession(
		identityId: string,
		refreshToken: string,
		db: PrismaExecutor = this.prisma,
	): Promise<void> {
		const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);

		await db.userSession.create({
			data: {
				identityId,
				refreshTokenHash: this.credentialService.createHash(refreshToken),
				expiresAt,
			},
		});
	}
}

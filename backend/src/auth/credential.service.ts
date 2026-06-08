import { Injectable } from '@nestjs/common';
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'crypto';
import { AuthProvider } from 'generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { PrismaExecutor } from '../../prisma/prisma-executor.type';

@Injectable()
export class CredentialService {
	constructor(private readonly prisma: PrismaService) {}

	async createEmailPasswordCredential(
		identityId: string,
		password: string,
		db: PrismaExecutor = this.prisma,
	): Promise<void> {
		await db.credential.create({
			data: {
				identityId,
				provider: AuthProvider.EMAIL_PASSWORD,
				passwordHash: this.hashSecret(password),
				isPrimary: true,
			},
		});
	}

    	 verifySecret(value: string, storedValue: string): boolean {
		const [salt, storedHash] = storedValue.split(':');

		if (!salt || !storedHash) {
			return false;
		}

		const derivedHash = scryptSync(value, salt, 64).toString('hex');
		const storedBuffer = Buffer.from(storedHash, 'hex');
		const derivedBuffer = Buffer.from(derivedHash, 'hex');

		if (storedBuffer.length !== derivedBuffer.length) {
			return false;
		}

		return timingSafeEqual(storedBuffer, derivedBuffer);
	}

	hashSecret(value: string): string {
		const salt = randomBytes(16).toString('hex');
		const derivedKey = scryptSync(value, salt, 64).toString('hex');

		return `${salt}:${derivedKey}`;
	}

    createHash(value: string): string {
		return createHash('sha256').update(value).digest('hex');
	}
}

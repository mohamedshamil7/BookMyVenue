import {
	Body,
	Controller,
	HttpException,
	HttpCode,
	Post,
	Req,
	Res,
	UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Controller('auth')
export class AuthController {
	constructor(private readonly authService: AuthService) {}

	@Post('register')
	async register(
		@Body() registerDto: RegisterDto,
		@Res({ passthrough: true }) response: Response,
	) {
        const data = await this.authService.register(registerDto);
        response.cookie('refreshToken', data.refreshToken, {
            httpOnly: true,
            secure: true,
            sameSite: 'lax',
        });
        
        return {
            data: data.data,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
        };
	}

	@Post('login')
	@HttpCode(200)
	async login(
		@Body() loginDto: LoginDto,
		@Res({ passthrough: true }) response: Response,
	) {
 const data = await this.authService.login(loginDto);
        response.cookie('refreshToken', data.refreshToken, {
            httpOnly: true,
            secure: true,
            sameSite: 'lax',
        });
        return{
            data: data.data,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,

        }
	}

	// @Post('logout')
	// @HttpCode(200)
	// async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
	// 	const refreshToken = this.extractCookie(request.headers.cookie, 'refreshToken');
	// 	await this.authService.logout(refreshToken);
	// 	response.clearCookie('refreshToken', this.refreshCookieOptions());
	// 	return { success: true };
	// }

}

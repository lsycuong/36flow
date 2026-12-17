import { Body, Controller, Post } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { Public } from '@yikart/36flow-auth'
import { ApiDoc, AppException, ResponseCode } from '@yikart/common'
import { UserRepository, UserType } from '@yikart/mongodb'
import jwt from 'jsonwebtoken'
import { config } from '../../config'
import { EmailCodeLoginDto, GoogleLoginDto, SendEmailCodeDto } from './login.dto'

interface GoogleJwtPayload {
  email?: string
  mail?: string
  name?: string
  picture?: string
  sub?: string
}

@ApiTags('User/Auth')
@Controller({ path: '/login', version: '2' })
export class LoginController {
  constructor(
    private readonly userRepository: UserRepository,
  ) {}

  @ApiDoc({
    summary: 'Google Login',
    description: 'Login or register user using Google ID token credential',
    body: GoogleLoginDto.schema,
  })
  @Public()
  @Post('google')
  async googleLogin(@Body() body: GoogleLoginDto) {
    if (!body.credential) {
      throw new AppException(ResponseCode.ValidationFailed, 'Google credential is required')
    }

    let payload: GoogleJwtPayload | null = null
    try {
      payload = jwt.decode(body.credential) as GoogleJwtPayload | null
    }
    catch {
      throw new AppException(ResponseCode.ValidationFailed, 'Invalid Google credential token')
    }

    const email = payload?.email || payload?.mail
    if (!email) {
      throw new AppException(ResponseCode.ValidationFailed, 'Could not resolve email from Google token')
    }

    let user = await this.userRepository.findByMail(email)
    if (!user) {
      const now = new Date()
      user = await this.userRepository.create({
        name: payload?.name || email.split('@')[0],
        mail: email.toLowerCase(),
        status: 1,
        userType: UserType.CREATOR,
        isDelete: false,
        avatar: payload?.picture,
        usedStorage: 0,
        storage: { total: 524288000 },
        locale: 'en-US',
        credits: 5000,
        createdAt: now,
        updatedAt: now,
      })
    }

    const token = jwt.sign(
      { id: user.id || user._id.toString(), mail: user.mail, name: user.name },
      config.auth.secret,
      { expiresIn: '7d' },
    )

    return {
      token,
      userInfo: user,
    }
  }

  @ApiDoc({
    summary: 'Send Email Code',
    body: SendEmailCodeDto.schema,
  })
  @Public()
  @Post('mail')
  async sendMailCode(@Body() _body: SendEmailCodeDto) {
    return null
  }

  @ApiDoc({
    summary: 'Email Code Login',
    body: EmailCodeLoginDto.schema,
  })
  @Public()
  @Post('mail/verify')
  async mailCodeVerify(@Body() body: EmailCodeLoginDto) {
    const email = body.mail.toLowerCase()
    let user = await this.userRepository.findByMail(email)
    if (!user) {
      const now = new Date()
      user = await this.userRepository.create({
        name: email.split('@')[0],
        mail: email,
        status: 1,
        userType: UserType.CREATOR,
        isDelete: false,
        usedStorage: 0,
        storage: { total: 524288000 },
        locale: 'en-US',
        credits: 5000,
        createdAt: now,
        updatedAt: now,
      })
    }

    const token = jwt.sign(
      { id: user.id || user._id.toString(), mail: user.mail, name: user.name },
      config.auth.secret,
      { expiresIn: '7d' },
    )

    return {
      token,
      userInfo: user,
    }
  }
}

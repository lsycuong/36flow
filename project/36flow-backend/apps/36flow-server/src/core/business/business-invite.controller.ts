import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { GetToken, TokenInfo } from '@yikart/36flow-auth'
import { ApiDoc } from '@yikart/common'
import { CreateInviteDto } from './business-invite.dto'
import { BusinessScoped, GetBusinessId, RequireBusinessPermission } from './business.decorator'
import { BusinessInviteService } from './business-invite.service'

@ApiTags('Businesses/Invites')
@Controller({ path: '/businesses/invites', version: '1' })
export class BusinessInviteController {
  constructor(private readonly businessInviteService: BusinessInviteService) {}

  @BusinessScoped()
  @RequireBusinessPermission('manageMembers')
  @ApiDoc({
    summary: '创建邀请',
    body: CreateInviteDto.schema,
  })
  @Post('/')
  async createInvite(
    @GetToken() token: TokenInfo,
    @GetBusinessId() businessId: string,
    @Body() body: CreateInviteDto,
  ) {
    return this.businessInviteService.createInvite({
      businessId,
      businessName: body.businessName ?? '',
      email: body.email,
      invitedBy: token.id,
      role: body.role,
      permissions: body.permissions,
    })
  }

  @ApiDoc({
    summary: '通过 token 接受邀请',
  })
  @Post('/accept/:token')
  async acceptInvite(
    @GetToken() token: TokenInfo,
    @Param('token') inviteToken: string,
  ) {
    return this.businessInviteService.acceptInvite(inviteToken, token.id)
  }

  @BusinessScoped()
  @RequireBusinessPermission('manageMembers')
  @ApiDoc({
    summary: '邀请列表',
  })
  @Get('/')
  async listInvites(@GetBusinessId() businessId: string) {
    return this.businessInviteService.listInvites(businessId)
  }

  @BusinessScoped()
  @RequireBusinessPermission('manageMembers')
  @ApiDoc({
    summary: '撤销邀请',
  })
  @Delete('/:inviteId')
  async revokeInvite(@Param('inviteId') inviteId: string) {
    return this.businessInviteService.revokeInvite(inviteId)
  }
}
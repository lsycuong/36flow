import { Body, Controller, Delete, Get, Param, Post, Patch } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { GetToken, TokenInfo } from '@yikart/36flow-auth'
import { ApiDoc } from '@yikart/common'
import {
  BusinessCreateDto,
  BusinessTransferOwnerDto,
  BusinessUpdateDto,
  BusinessUpdateMemberPermissionsDto,
} from './business.dto'
import { BusinessScoped, GetBusinessId, RequireBusinessPermission } from './business.decorator'
import { BusinessMemberVo } from './business-member.vo'
import { BusinessService } from './business.service'
import { BusinessVo } from './business.vo'

@ApiTags('Businesses')
@Controller({ path: '/businesses', version: '1' })
export class BusinessController {
  constructor(private readonly businessService: BusinessService) {}

  @ApiDoc({
    summary: '商家列表（当前用户所属）',
    response: [BusinessVo],
  })
  @Get('/')
  async list(@GetToken() token: TokenInfo) {
    await this.businessService.ensureDefaultBusiness(token.id, this.resolveDefaultName(token))
    return (await this.businessService.list(token.id))
      .map(business => BusinessVo.create(business))
  }

  private resolveDefaultName(token: TokenInfo): string {
    return (token.name || token.mail || 'My Business').trim() || 'My Business'
  }

  @ApiDoc({
    summary: '创建商家',
    body: BusinessCreateDto.schema,
    response: BusinessVo,
  })
  @Post('/')
  async create(
    @GetToken() token: TokenInfo,
    @Body() body: BusinessCreateDto,
  ) {
    return BusinessVo.create(await this.businessService.create(token.id, body))
  }

  @ApiDoc({
    summary: '商家详情',
    response: BusinessVo,
  })
  @Get('/:businessId')
  async get(
    @GetToken() token: TokenInfo,
    @Param('businessId') businessId: string,
  ) {
    return BusinessVo.create(await this.businessService.get(token.id, businessId))
  }

  @ApiDoc({
    summary: '更新商家',
    body: BusinessUpdateDto.schema,
    response: BusinessVo,
  })
  @Patch('/:businessId')
  async update(
    @GetToken() token: TokenInfo,
    @Param('businessId') businessId: string,
    @Body() body: BusinessUpdateDto,
  ) {
    return BusinessVo.create(await this.businessService.update(token.id, businessId, body))
  }

  @ApiDoc({
    summary: '设为默认商家',
    response: BusinessVo,
  })
  @Post('/:businessId/default')
  async setDefault(
    @GetToken() token: TokenInfo,
    @Param('businessId') businessId: string,
  ) {
    return BusinessVo.create(await this.businessService.setDefault(token.id, businessId))
  }

  @ApiDoc({
    summary: '删除商家（软删除）',
  })
  @Delete('/:businessId')
  async softDelete(
    @GetToken() token: TokenInfo,
    @Param('businessId') businessId: string,
  ) {
    return this.businessService.softDelete(token.id, businessId)
  }

  @ApiDoc({
    summary: '转移所有权给一名 ADMIN',
    body: BusinessTransferOwnerDto.schema,
  })
  @Post('/:businessId/transfer-owner')
  async transferOwner(
    @GetToken() token: TokenInfo,
    @Param('businessId') businessId: string,
    @Body() body: BusinessTransferOwnerDto,
  ) {
    return this.businessService.transferOwner(businessId, token.id, body.targetUserId)
  }

  @ApiDoc({
    summary: '商家成员列表',
    response: [BusinessMemberVo],
  })
  @Get('/:businessId/members')
  async listMembers(
    @GetToken() token: TokenInfo,
    @Param('businessId') businessId: string,
  ) {
    await this.businessService.requireOwnerAccess(token.id, businessId)
    return (await this.businessService.listMembers(businessId))
      .map(member => BusinessMemberVo.create(member))
  }

  @ApiDoc({
    summary: '更新成员权限',
    body: BusinessUpdateMemberPermissionsDto.schema,
  })
  @Patch('/:businessId/members/:targetUserId/permissions')
  async updateMemberPermissions(
    @GetToken() token: TokenInfo,
    @Param('businessId') businessId: string,
    @Param('targetUserId') targetUserId: string,
    @Body() body: BusinessUpdateMemberPermissionsDto,
  ) {
    return this.businessService.updateMemberPermissions(
      businessId,
      token.id,
      targetUserId,
      body.permissions,
    )
  }

  @ApiDoc({
    summary: '移除成员',
  })
  @Delete('/:businessId/members/:targetUserId')
  async removeMember(
    @GetToken() token: TokenInfo,
    @Param('businessId') businessId: string,
    @Param('targetUserId') targetUserId: string,
  ) {
    return this.businessService.removeMember(businessId, token.id, targetUserId)
  }

  @BusinessScoped()
  @RequireBusinessPermission('connectChannel')
  @ApiDoc({
    summary: '商家已绑定渠道列表',
  })
  @Get('/scoped/channels')
  async listScopedChannels(@GetBusinessId() businessId: string) {
    return this.businessService.listChannels(businessId)
  }

  @BusinessScoped()
  @RequireBusinessPermission('connectChannel')
  @ApiDoc({
    summary: '绑定渠道到商家',
  })
  @Post('/scoped/channels/:accountId')
  async attachScopedChannel(
    @GetToken() token: TokenInfo,
    @GetBusinessId() businessId: string,
    @Param('accountId') accountId: string,
  ) {
    return this.businessService.attachChannel(businessId, accountId, token.id)
  }

  @BusinessScoped()
  @RequireBusinessPermission('connectChannel')
  @ApiDoc({
    summary: '解绑渠道',
  })
  @Delete('/scoped/channels/:accountId')
  async detachScopedChannel(
    @GetBusinessId() businessId: string,
    @Param('accountId') accountId: string,
  ) {
    return this.businessService.detachChannel(businessId, accountId)
  }
}
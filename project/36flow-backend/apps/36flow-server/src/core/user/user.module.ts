import { Global, Module } from '@nestjs/common'
import { LoginController } from './login.controller'
import { UserController } from './user.controller'
import { UserService } from './user.service'

@Global()
@Module({
  controllers: [UserController, LoginController],
  providers: [UserService],
  exports: [UserService],
})
export class UserModule { }

import type { DynamicModule, FactoryProvider, ModuleMetadata } from '@nestjs/common'
import { Module } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { JwtModule } from '@nestjs/jwt'
import { FLOW36_AUTH_OPTIONS, Flow36AuthOptions } from './36flow-auth.config'
import { Flow36AuthGuard } from './36flow-auth.guard'

export interface Flow36AuthModuleAsyncOptions<TTokenInfo = unknown> {
  imports?: ModuleMetadata['imports']
  inject?: FactoryProvider['inject']
  useFactory: (...args: any[]) => Flow36AuthOptions<TTokenInfo> | Promise<Flow36AuthOptions<TTokenInfo>>
}

@Module({})
export class Flow36AuthModule {
  static forRootAsync<TTokenInfo = unknown>(options: Flow36AuthModuleAsyncOptions<TTokenInfo>): DynamicModule {
    return {
      global: true,
      module: Flow36AuthModule,
      imports: [
        ...(options.imports ?? []),
        JwtModule.register({}),
      ],
      providers: [
        {
          provide: FLOW36_AUTH_OPTIONS,
          useFactory: options.useFactory,
          inject: options.inject ?? [],
        },
        {
          provide: APP_GUARD,
          useClass: Flow36AuthGuard,
        },
      ],
    }
  }
}

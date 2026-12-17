import * as http from 'node:http'
import * as https from 'node:https'
import { startApplication } from '@yikart/common'
import { AppModule } from './app.module'
import { config } from './config'

Object.assign(http.globalAgent, { keepAlive: true, maxSockets: 200 })
Object.assign(https.globalAgent, { keepAlive: true, maxSockets: 200 })

startApplication(AppModule, config, {
  setupApp: (app) => {
    app.enableCors()
  },
})

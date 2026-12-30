import inert from '@hapi/inert'

import { config } from '#src/config/config.js'
import { health } from '#src/server/health/index.js'
import { home } from '#src/server/home/index.js'
import { serveStaticFiles } from '#src/server/common/helpers/serve-static-files.js'
import { about } from '#src/server/about/index.js'
import { exemption } from '#src/server/exemption/index.js'
import { marineLicence } from '#src/server/marine-licence/index.js'
import { declaration } from '#src/server/declaration/index.js'
import { serviceHome } from '#src/server/service-home/index.js'
import { publicRegisterBrowse } from '#src/server/public-register/index.js'
import { auth } from '#src/server/auth/index.js'
import { help } from '#src/server/help/index.js'
import { browserLogs } from '#src/server/browser-logs/index.js'
import { internalUserAdmin } from '#src/server/internal-user-admin/index.js'
import { postLogin } from '#src/server/defraid-post-login/index.js'
import { defraIdGuidance } from '#src/server/defraid-guidance/index.js'
import { selfServiceMarineLicenceGuidance } from '#src/server/defraid-guidance/self-service-marine-licence/index.js'
import { journeySelfServiceStart } from '#src/server/journey/self-service/start/index.js'
import { journeySelfServiceQuestion } from '#src/server/journey/self-service/question/index.js'
import { journeySelfServiceOutcome } from '#src/server/journey/self-service/outcome/index.js'
import { journeySelfServiceOutcomeDocument } from '#src/server/journey/self-service/outcome-document/index.js'
import { journeySelfServiceInvalid } from '#src/server/journey/self-service/invalid/index.js'
import { journeySelfServiceDataQualityInit } from '#src/server/journey/self-service/services/data-quality-init.js'
import { notFound } from '#src/server/not-found/index.js'

export const router = {
  plugin: {
    name: 'router',
    async register(server) {
      await server.register([inert])

      // Health-check route. Used by platform to check if service is running, do not remove!
      await server.register([health])

      // Browser error logging API
      await server.register([browserLogs])

      // Application specific routes, add your own routes here
      const plugins = [
        exemption,
        about,
        home,
        auth,
        help,
        postLogin,
        defraIdGuidance,
        internalUserAdmin,
        marineLicence,
        declaration,
        serviceHome
      ]

      if (config.get('publicRegister.enabled')) {
        plugins.push(publicRegisterBrowse)
      }

      if (config.get('selfServiceMarineLicence.enabled')) {
        plugins.push(selfServiceMarineLicenceGuidance)
      }

      if (config.get('selfService.enabled')) {
        plugins.push(
          journeySelfServiceStart,
          journeySelfServiceQuestion,
          journeySelfServiceOutcome,
          journeySelfServiceOutcomeDocument,
          journeySelfServiceInvalid,
          journeySelfServiceDataQualityInit
        )
      }

      await server.register(plugins)

      // Static assets
      await server.register([serveStaticFiles])

      // Explicit 404 route so unknown URLs run the normal request lifecycle (cookies, session,
      // CSRF, cookie banner) instead of hapi's bare internal notFound handler. The router ranks
      // every literal-prefixed route above this bare wildcard, so registration order is not
      // load-bearing; it is last for readability.
      await server.register([notFound])
    }
  }
}

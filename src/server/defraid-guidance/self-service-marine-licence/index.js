import { routes } from '#src/server/common/constants/routes.js'
import { selfServiceMarineLicenceController } from './controller.js'

export const selfServiceMarineLicenceGuidance = {
  plugin: {
    name: 'selfServiceMarineLicenceGuidance',
    register(server) {
      server.route([
        {
          method: 'GET',
          path: routes.defraIdGuidance.SELF_SERVICE_MARINE_LICENCE,
          ...selfServiceMarineLicenceController
        }
      ])
    }
  }
}

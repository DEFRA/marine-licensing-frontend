import Boom from '@hapi/boom'
import { marineLicenceRoutes } from '#src/server/common/constants/routes.js'
import { viewDetailsController } from '#src/server/marine-licence/view-details/controller.js'
import { viewMarineLicencePublicParamsSchema } from '#src/server/marine-licence/view-marine-licence-public/schema.js'

export const viewMarineLicencePublicUserRoutes = [
  {
    method: 'GET',
    options: {
      auth: false,
      validate: {
        params: viewMarineLicencePublicParamsSchema,
        failAction: () => Boom.forbidden()
      }
    },
    path: `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS_PUBLIC}/{applicationReference}`,
    ...viewDetailsController
  }
]

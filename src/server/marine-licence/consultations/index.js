import { routes } from '#src/server/common/constants/routes.js'
import {
  consultationsController,
  consultationsPostController
} from './controller.js'

export const consultationsRoutes = [
  {
    method: 'GET',
    path: routes.CONSULTATIONS,
    ...consultationsController
  },
  {
    method: 'POST',
    path: routes.CONSULTATIONS,
    ...consultationsPostController
  }
]

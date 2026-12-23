import { routes } from '#src/server/common/constants/routes.js'
import { closedConsultationsController } from './controller.js'

export const closedConsultationsRoutes = [
  {
    method: 'GET',
    path: routes.CONSULTATIONS_CLOSED,
    ...closedConsultationsController
  }
]

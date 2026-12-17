import {
  consultationAssignController,
  consultationAssignSubmitController,
  consultationUnassignSubmitController
} from '#src/server/marine-licence/consultation-assign/controller.js'
import { marineLicenceConsultationDetailsRoutes } from '#src/server/common/constants/routes.js'

export const consultationAssignRoutes = [
  {
    method: 'GET',
    path: marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_ASSIGN,
    ...consultationAssignController
  },
  {
    method: 'POST',
    path: marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_ASSIGN,
    ...consultationAssignSubmitController
  },
  {
    method: 'POST',
    path: marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_UNASSIGN,
    ...consultationUnassignSubmitController
  }
]

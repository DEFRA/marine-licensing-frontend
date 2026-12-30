import Boom from '@hapi/boom'
import {
  marineLicenceConsultationDetailsRoutes,
  marineLicenceRoutes
} from '#src/server/common/constants/routes.js'
import { validateConsulteeUserSession } from '#src/server/common/helpers/user-session-validators.js'
import { fetchConsultation } from '#src/server/common/helpers/marine-licence/consultation/fetch-consultation.js'
import { canRespond } from '#src/server/common/helpers/marine-licence/consultation/utils.js'
import { getUserSession } from '#src/server/common/plugins/auth/utils.js'
import { getConsultationUsers } from '#src/server/common/helpers/marine-licence/consultation/assignable-users.js'
import {
  getAssignSuccess,
  getConsultationsPath
} from '#src/server/marine-licence/consultations/utils.js'
import {
  CONSULTATION_TYPE_CODE,
  CONSULTATION_VIEW
} from '#src/server/common/constants/marine-licence.js'
import { buildConsultationDetailsViewModel } from '#src/server/marine-licence/consultation-details/utils.js'

export const notificationOfApplicationViewRoute =
  'marine-licence/consultation-details/notification-of-application/index'

export const requestForAdviceViewRoute =
  'marine-licence/consultation-details/request-for-advice/index'

const consultationTypeRoutes = {
  [CONSULTATION_TYPE_CODE.APPLICATION_NOTIFICATION]:
    marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_NOTIFICATION_OF_APPLICATION,
  [CONSULTATION_TYPE_CODE.REQUEST_FOR_ADVICE]:
    marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_REQUEST_FOR_ADVICE
}

export const consultationDetailsController = {
  options: {
    pre: [validateConsulteeUserSession]
  },
  async handler(request, h) {
    const { marineLicenceId } = request.params
    const consultation = await fetchConsultation(request, marineLicenceId)
    const route = consultationTypeRoutes[consultation?.consultationType]

    if (!route) {
      throw Boom.notFound('Consultation not found')
    }

    return h.redirect(route.replace('{marineLicenceId}', marineLicenceId))
  }
}

const createConsultationPageController = (consultationType, viewRoute) => ({
  options: {
    pre: [validateConsulteeUserSession]
  },
  async handler(request, h) {
    const { marineLicenceId } = request.params
    const consultation = await fetchConsultation(request, marineLicenceId)

    if (consultation?.consultationType !== consultationType) {
      throw Boom.notFound('Consultation not found')
    }

    const userSession = await getUserSession(
      request,
      request.state?.userSession
    )
    const users = await getConsultationUsers(
      request,
      userSession?.organisationId,
      [consultation.assignedTo]
    )
    const assignSuccess = await getAssignSuccess(request, {
      consultations: [consultation],
      contactId: userSession?.contactId,
      getUsers: () => users
    })
    const viewModel = buildConsultationDetailsViewModel(consultation, users)
    const consultationView = viewModel.isClosed
      ? CONSULTATION_VIEW.CLOSED
      : CONSULTATION_VIEW.OPEN

    return h.view(viewRoute, {
      ...viewModel,
      pageTitle: viewModel.heading,
      consultationId: marineLicenceId,
      canRespond: canRespond(consultation, userSession),
      consultationView,
      viewApplicationLink: `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS}/${marineLicenceId}`,
      responseLink:
        marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_RESPONSE.replace(
          '{marineLicenceId}',
          marineLicenceId
        ),
      assignPath:
        marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_ASSIGN,
      backLink: getConsultationsPath(consultationView),
      assignSuccess
    })
  }
})

export const notificationOfApplicationController =
  createConsultationPageController(
    CONSULTATION_TYPE_CODE.APPLICATION_NOTIFICATION,
    notificationOfApplicationViewRoute
  )

export const requestForAdviceController = createConsultationPageController(
  CONSULTATION_TYPE_CODE.REQUEST_FOR_ADVICE,
  requestForAdviceViewRoute
)

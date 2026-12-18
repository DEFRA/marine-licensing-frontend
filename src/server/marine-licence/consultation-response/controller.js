import Boom from '@hapi/boom'
import {
  apiRoutes,
  routes,
  marineLicenceConsultationDetailsRoutes
} from '#src/server/common/constants/routes.js'
import { authenticatedPatchRequest } from '#src/server/common/helpers/authenticated-requests.js'
import { validateConsulteeUserSession } from '#src/server/common/helpers/user-session-validators.js'
import { fetchConsultation } from '#src/server/common/helpers/marine-licence/consultation/fetch-consultation.js'
import { canRespond } from '#src/server/common/helpers/marine-licence/consultation/utils.js'
import { getUserSession } from '#src/server/common/plugins/auth/utils.js'
import {
  errorDescriptionByFieldName,
  mapErrorsForDisplay
} from '#src/server/common/helpers/errors.js'
import { consultationResponseSchema } from '#src/server/marine-licence/consultation-response/schema.js'
import { CONSULTATION_TYPE_CODE } from '#src/server/common/constants/marine-licence.js'
import {
  ASSIGN_ACTION,
  CONSULTATION_ASSIGN_SUCCESS_KEY
} from '#src/server/common/constants/cache.js'
import { getClosingDate } from '#src/server/marine-licence/consultations/closing-date.js'

export const CONSULTATION_RESPONSE_VIEW_ROUTE =
  'marine-licence/consultation-response/index'

export const errorMessages = {
  CONSULTATION_RESPONSE_REQUIRED: 'Enter your response to the consultation',
  CONSULTATION_RESPONSE_MAX_LENGTH:
    'Your response to the consultation must be 1000 characters or fewer'
}

const REQUEST_FOR_ADVICE_TITLE = 'Respond to this request for advice'
const APPLICATION_NOTIFICATION_TITLE =
  'Respond to this marine licence application'

const getConsultationDetailsLink = (marineLicenceId) =>
  marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_DETAILS.replace(
    '{marineLicenceId}',
    marineLicenceId
  )

const getConsultation = async (request) => {
  const consultation = await fetchConsultation(
    request,
    request.params.marineLicenceId
  )

  if (!consultation) {
    throw Boom.notFound('Consultation not found')
  }

  return consultation
}

const canCurrentUserRespond = async (request, consultation) => {
  const userSession = await getUserSession(request, request.state?.userSession)

  return canRespond(consultation, userSession)
}

const getPageTitle = (consultation) =>
  consultation?.consultationType ===
  CONSULTATION_TYPE_CODE.APPLICATION_NOTIFICATION
    ? {
        pageTitle: APPLICATION_NOTIFICATION_TITLE,
        heading: APPLICATION_NOTIFICATION_TITLE
      }
    : {
        pageTitle: REQUEST_FOR_ADVICE_TITLE,
        heading: REQUEST_FOR_ADVICE_TITLE
      }

const getViewContext = (request, consultation) => ({
  ...getPageTitle(consultation),
  pageCaption: `${consultation.applicationReference} - ${consultation.projectName}`,
  closingDate: getClosingDate(consultation.closingDate)?.format('D MMMM YYYY'),
  isRequestForAdvice:
    consultation.consultationType === CONSULTATION_TYPE_CODE.REQUEST_FOR_ADVICE,
  notes: consultation.notes,
  backLink: getConsultationDetailsLink(request.params.marineLicenceId)
})

export const consultationResponseController = {
  options: {
    pre: [validateConsulteeUserSession]
  },
  async handler(request, h) {
    const consultation = await getConsultation(request)

    if (!(await canCurrentUserRespond(request, consultation))) {
      return h.redirect(routes.CONSULTATIONS)
    }

    return h.view(
      CONSULTATION_RESPONSE_VIEW_ROUTE,
      getViewContext(request, consultation)
    )
  }
}

export const consultationResponseSubmitController = {
  options: {
    pre: [validateConsulteeUserSession],
    validate: {
      payload: consultationResponseSchema,
      failAction: async (request, h, err) => {
        const errorSummary = mapErrorsForDisplay(err.details, errorMessages)
        const consultation = await getConsultation(request)

        return h
          .view(CONSULTATION_RESPONSE_VIEW_ROUTE, {
            ...getViewContext(request, consultation),
            payload: request.payload,
            errors: errorDescriptionByFieldName(errorSummary),
            errorSummary
          })
          .takeover()
      }
    }
  },
  async handler(request, h) {
    const { marineLicenceId } = request.params

    const consultation = await getConsultation(request)

    if (!(await canCurrentUserRespond(request, consultation))) {
      return h.redirect(routes.CONSULTATIONS)
    }

    await authenticatedPatchRequest(
      request,
      apiRoutes.UPDATE_CONSULTATION_REQUEST,
      {
        response: request.payload.consultationResponse,
        id: marineLicenceId
      }
    )

    request.yar.flash(
      CONSULTATION_ASSIGN_SUCCESS_KEY,
      {
        ids: [marineLicenceId],
        action: ASSIGN_ACTION.RESPOND,
        projectName: consultation.projectName,
        applicationReference: consultation.applicationReference
      },
      true
    )

    return h.redirect(routes.CONSULTATIONS)
  }
}

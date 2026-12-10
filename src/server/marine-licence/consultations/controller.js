import {
  buildTableHeadings,
  fetchConsultations,
  formatConsultationsForDisplay,
  getAssignSuccess,
  toConsultationViewModel
} from '#src/server/marine-licence/consultations/utils.js'
import { isOpenConsultation } from '#src/server/marine-licence/consultations/closing-date.js'
import {
  parseSortQuery,
  sortConsultations
} from '#src/server/marine-licence/consultations/sort.js'
import { validateConsulteeUserSession } from '#src/server/common/helpers/user-session-validators.js'
import {
  marineLicenceConsultationDetailsRoutes,
  routes
} from '#src/server/common/constants/routes.js'
import { CONSULTATIONS_ERROR_KEY } from '#src/server/common/constants/cache.js'
import { errorDescriptionByFieldName } from '#src/server/common/helpers/errors.js'
import { getUserSession } from '#src/server/common/plugins/auth/utils.js'
import { getConsultationUsers } from '#src/server/common/helpers/marine-licence/consultation/assignable-users.js'

export const CONSULTATIONS_VIEW_ROUTE = 'marine-licence/consultations/index'

const CONSULTATIONS_PAGE_TITLE = 'Consultations'

const getAssignErrors = (request) => {
  const errorSummary = request.yar.flash(CONSULTATIONS_ERROR_KEY)

  if (!errorSummary.length) {
    return {}
  }

  return { errorSummary, errors: errorDescriptionByFieldName(errorSummary) }
}

const fetchConsultationsOrEmpty = async (request) => {
  try {
    return await fetchConsultations(request)
  } catch (error) {
    request.logger.error({ err: error }, 'Error fetching consultations')
    return []
  }
}

const getUsersOrEmpty = async (request, organisationId, consultations) => {
  try {
    return await getConsultationUsers(
      request,
      organisationId,
      consultations.map(({ assignedTo }) => assignedTo)
    )
  } catch (error) {
    request.logger.error({ err: error }, 'Error fetching consultation users')
    return {}
  }
}

export const consultationsController = {
  options: {
    pre: [validateConsulteeUserSession]
  },
  handler: async (request, h) => {
    const now = new Date()
    const sortState = parseSortQuery(request.query)
    const userSession = await getUserSession(
      request,
      request.state?.userSession
    )
    const consultations = await fetchConsultationsOrEmpty(request)
    const users = await getUsersOrEmpty(
      request,
      userSession?.organisationId,
      consultations
    )
    const open = consultations
      .map((consultation) => toConsultationViewModel(consultation, now, users))
      .filter(isOpenConsultation)
    const assignSuccess = await getAssignSuccess(request, {
      consultations,
      contactId: userSession?.contactId,
      getUsers: () => users
    })

    return h.view(CONSULTATIONS_VIEW_ROUTE, {
      pageTitle: CONSULTATIONS_PAGE_TITLE,
      heading: CONSULTATIONS_PAGE_TITLE,
      openConsultationsPath: routes.CONSULTATIONS,
      assignPath:
        marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_ASSIGN,
      headings: buildTableHeadings(sortState),
      consultations: formatConsultationsForDisplay(
        sortConsultations(open, sortState)
      ),
      ...getAssignErrors(request),
      assignSuccess
    })
  }
}

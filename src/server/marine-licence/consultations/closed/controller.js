import {
  buildStatusNavigation,
  buildTableHeadings,
  formatConsultationsForDisplay,
  getAssignErrors,
  getAssignSuccess,
  toConsultationViewModel
} from '#src/server/marine-licence/consultations/utils.js'
import { loadConsultations } from '#src/server/marine-licence/consultations/load-consultations.js'
import { getResultsCaption } from '#src/server/marine-licence/consultations/filters.js'
import {
  parseSortQuery,
  sortConsultations
} from '#src/server/marine-licence/consultations/sort.js'
import { validateConsulteeUserSession } from '#src/server/common/helpers/user-session-validators.js'
import {
  marineLicenceConsultationDetailsRoutes,
  routes
} from '#src/server/common/constants/routes.js'
import { CONSULTATION_VIEW } from '#src/server/common/constants/marine-licence.js'

export const CLOSED_CONSULTATIONS_VIEW_ROUTE =
  'marine-licence/consultations/closed/index'

const buildViewModel = (
  { consultations, openCount, closedCount, users, userSession },
  sortQuery
) => {
  const now = new Date()
  const sortState = parseSortQuery(sortQuery)
  const organisationName = userSession?.organisationName || ''

  const rows = consultations.map((consultation) =>
    toConsultationViewModel(consultation, now, users)
  )

  return {
    statusNavigation: buildStatusNavigation({
      openCount,
      closedCount,
      view: CONSULTATION_VIEW.CLOSED
    }),
    consultationView: CONSULTATION_VIEW.CLOSED,
    tableCaption: 'Closed consultations',
    assignPath:
      marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_ASSIGN,
    sortState,
    headings: buildTableHeadings(sortState, routes.CONSULTATIONS_CLOSED),
    consultations: formatConsultationsForDisplay(
      sortConsultations(rows, sortState),
      { showCountdown: false }
    ),
    resultsCaption: getResultsCaption(rows.length, {}, organisationName, [])
  }
}

export const closedConsultationsController = {
  options: {
    pre: [validateConsulteeUserSession]
  },
  handler: async (request, h) => {
    const { sort, order } = request.query
    const data = await loadConsultations(request, {}, CONSULTATION_VIEW.CLOSED)
    const assignSuccess = await getAssignSuccess(request, {
      contactId: data.userSession?.contactId,
      getUsers: () => data.users
    })

    return h.view(CLOSED_CONSULTATIONS_VIEW_ROUTE, {
      pageTitle: 'Closed consultations',
      heading: 'Consultations',
      ...buildViewModel(data, { sort, order }),
      ...getAssignErrors(request),
      assignSuccess
    })
  }
}

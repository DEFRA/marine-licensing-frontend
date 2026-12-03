import {
  buildTableHeadings,
  fetchConsultations,
  formatConsultationsForDisplay,
  toConsultationViewModel
} from '#src/server/marine-licence/consultations/utils.js'
import { isOpenConsultation } from '#src/server/marine-licence/consultations/closing-date.js'
import {
  parseSortQuery,
  sortConsultations
} from '#src/server/marine-licence/consultations/sort.js'
import { validateConsulteeUserSession } from '#src/server/common/helpers/user-session-validators.js'
import { routes } from '#src/server/common/constants/routes.js'

export const CONSULTATIONS_VIEW_ROUTE = 'marine-licence/consultations/index'

const CONSULTATIONS_PAGE_TITLE = 'Consultations'

const fetchConsultationsOrEmpty = async (request) => {
  try {
    return await fetchConsultations(request)
  } catch (error) {
    request.logger.error({ err: error }, 'Error fetching consultations')
    return []
  }
}

export const consultationsController = {
  options: {
    pre: [validateConsulteeUserSession]
  },
  handler: async (request, h) => {
    const now = new Date()
    const sortState = parseSortQuery(request.query)
    const open = (await fetchConsultationsOrEmpty(request))
      .map((consultation) => toConsultationViewModel(consultation, now))
      .filter(isOpenConsultation)

    return h.view(CONSULTATIONS_VIEW_ROUTE, {
      pageTitle: CONSULTATIONS_PAGE_TITLE,
      heading: CONSULTATIONS_PAGE_TITLE,
      openConsultationsPath: routes.CONSULTATIONS,
      headings: buildTableHeadings(sortState),
      consultations: formatConsultationsForDisplay(
        sortConsultations(open, sortState)
      )
    })
  }
}

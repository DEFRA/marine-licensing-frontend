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

const fetchOpenConsultations = async (request) => {
  try {
    const now = new Date()
    const open = (await fetchConsultations(request))
      .map((consultation) => toConsultationViewModel(consultation, now))
      .filter(isOpenConsultation)

    const missingDuration = open.filter(({ closingDate }) => !closingDate)
    if (missingDuration.length) {
      request.logger.warn(
        `Open consultations without a closing date: ${missingDuration
          .map(({ applicationReference }) => applicationReference)
          .join(', ')}`
      )
    }

    return open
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
    const sortState = parseSortQuery(request.query)
    const open = sortConsultations(
      await fetchOpenConsultations(request),
      sortState
    )

    return h.view(CONSULTATIONS_VIEW_ROUTE, {
      pageTitle: CONSULTATIONS_PAGE_TITLE,
      heading: CONSULTATIONS_PAGE_TITLE,
      openConsultationsPath: routes.CONSULTATIONS,
      headings: buildTableHeadings(sortState),
      consultations: formatConsultationsForDisplay(open)
    })
  }
}

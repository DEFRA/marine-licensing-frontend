import {
  buildStatusNavigation,
  buildTableHeadings,
  formatConsultationsForDisplay,
  getAssignErrors,
  getAssignSuccess,
  toConsultationViewModel
} from '#src/server/marine-licence/consultations/utils.js'
import { loadConsultations } from '#src/server/marine-licence/consultations/load-consultations.js'
import {
  getAreaOptions,
  getAssigneeOptions,
  getClosingSoonOptions,
  getFilterCategories,
  getResultsCaption,
  getShowOptions,
  getTypeOptions,
  isAnyFilterApplied,
  pickFilters
} from '#src/server/marine-licence/consultations/filters.js'
import {
  parseSortQuery,
  sortConsultations
} from '#src/server/marine-licence/consultations/sort.js'
import { validateConsulteeUserSession } from '#src/server/common/helpers/user-session-validators.js'
import {
  marineLicenceConsultationDetailsRoutes,
  routes
} from '#src/server/common/constants/routes.js'
import { CONSULTATIONS_FILTER_SESSION_KEY } from '#src/server/common/constants/cache.js'
import { statusCodes } from '#src/server/common/constants/status-codes.js'
import { isClientSideFetchRequest } from '#src/server/common/helpers/is-client-side-fetch-request.js'
import {
  CONSULTATION_FILTER_SHOW,
  CONSULTATION_VIEW
} from '#src/server/common/constants/marine-licence.js'
import { consultationsFilterSchema } from '#src/server/marine-licence/consultations/schema.js'

export const CONSULTATIONS_VIEW_ROUTE = 'marine-licence/consultations/index'
export const CONSULTATIONS_RESULTS_VIEW_ROUTE =
  'marine-licence/consultations/partials/fetch-response.njk'

const CONSULTATIONS_PAGE_TITLE = 'Consultations'
const RESULTS_ANCHOR = '#app-consultation-results'

const toSortParams = ({ sort, order }) => {
  const params = new URLSearchParams()

  if (sort) {
    params.set('sort', sort)

    if (order) {
      params.set('order', order)
    }
  }

  return params
}

const getSortQueryString = (sortQuery) => {
  const params = toSortParams(sortQuery)
  return params.size ? `?${params}` : ''
}

const getClearHref = (sortQuery) => {
  const params = toSortParams(sortQuery)
  params.set('clear', 'true')
  return `${routes.CONSULTATIONS}?${params}`
}

const buildViewModel = (
  {
    consultations,
    openCount,
    closedCount,
    assignees,
    appliedFilters,
    users,
    userSession
  },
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
      view: CONSULTATION_VIEW.OPEN
    }),
    consultationView: CONSULTATION_VIEW.OPEN,
    tableCaption: 'Open consultations',
    assignPath:
      marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_ASSIGN,
    organisationName,
    sortState,
    headings: buildTableHeadings(sortState),
    consultations: formatConsultationsForDisplay(
      sortConsultations(rows, sortState)
    ),
    resultsCaption: getResultsCaption(
      rows.length,
      appliedFilters,
      organisationName,
      assignees
    ),
    filters: appliedFilters,
    isFilterApplied: isAnyFilterApplied(appliedFilters),
    filterCategories: getFilterCategories(appliedFilters, assignees),
    clearHref: getClearHref(sortQuery),
    showValues: CONSULTATION_FILTER_SHOW,
    showOptions: getShowOptions(
      appliedFilters.show,
      organisationName,
      assignees.length > 0
    ),
    assigneeOptions: getAssigneeOptions(assignees, appliedFilters.assignee),
    typeOptions: getTypeOptions(appliedFilters.type),
    closingSoonOptions: getClosingSoonOptions(appliedFilters.closingSoon),
    areaOptions: getAreaOptions(appliedFilters.area)
  }
}

export const consultationsController = {
  options: {
    pre: [validateConsulteeUserSession]
  },
  handler: async (request, h) => {
    const { sort, order, clear } = request.query

    if (clear === 'true') {
      request.yar.clear(CONSULTATIONS_FILTER_SESSION_KEY)
      return h.redirect(
        `${routes.CONSULTATIONS}${getSortQueryString({ sort, order })}`
      )
    }

    const filters = request.yar.get(CONSULTATIONS_FILTER_SESSION_KEY) ?? {}
    const data = await loadConsultations(request, filters)
    const assignSuccess = await getAssignSuccess(request, {
      contactId: data.userSession?.contactId,
      getUsers: () => data.users
    })

    return h.view(CONSULTATIONS_VIEW_ROUTE, {
      pageTitle: CONSULTATIONS_PAGE_TITLE,
      heading: CONSULTATIONS_PAGE_TITLE,
      ...buildViewModel(data, { sort, order }),
      ...getAssignErrors(request),
      assignSuccess
    })
  }
}

const consultationsPayloadFailAction = (request, h, error) => {
  request.logger.error({ err: error }, 'Invalid consultations filter payload')

  if (isClientSideFetchRequest(request)) {
    return h.response().code(statusCodes.badRequest).takeover()
  }

  return h.redirect(routes.CONSULTATIONS).takeover()
}

export const consultationsPostController = {
  options: {
    pre: [validateConsulteeUserSession],
    validate: {
      payload: consultationsFilterSchema,
      failAction: consultationsPayloadFailAction
    }
  },
  handler: async (request, h) => {
    const { payload } = request
    const filters = pickFilters(payload)
    const sortQuery = { sort: payload.sort, order: payload.order }

    request.yar.set(CONSULTATIONS_FILTER_SESSION_KEY, filters)

    if (isClientSideFetchRequest(request)) {
      return h.view(CONSULTATIONS_RESULTS_VIEW_ROUTE, {
        heading: CONSULTATIONS_PAGE_TITLE,
        ...buildViewModel(await loadConsultations(request, filters), sortQuery)
      })
    }

    return h.redirect(
      `${routes.CONSULTATIONS}${getSortQueryString(sortQuery)}${RESULTS_ANCHOR}`
    )
  }
}

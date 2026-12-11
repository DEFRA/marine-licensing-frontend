import {
  buildTableHeadings,
  fetchConsultations,
  formatConsultationsForDisplay,
  toConsultationViewModel
} from '#src/server/marine-licence/consultations/utils.js'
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
import { getUserSession } from '#src/server/common/plugins/auth/utils.js'
import { routes } from '#src/server/common/constants/routes.js'
import { statusCodes } from '#src/server/common/constants/status-codes.js'
import { isClientSideFetchRequest } from '#src/server/common/helpers/is-client-side-fetch-request.js'
import { CONSULTATION_FILTER_SHOW } from '#src/server/common/constants/marine-licence.js'
import { consultationsFilterSchema } from '#src/server/common/validation/consultations/schema.js'

export const CONSULTATIONS_VIEW_ROUTE = 'marine-licence/consultations/index'
export const CONSULTATIONS_RESULTS_VIEW_ROUTE =
  'marine-licence/consultations/partials/fetch-response.njk'

export const CONSULTATIONS_FILTER_SESSION_KEY = 'consultationsFilters'

const CONSULTATIONS_PAGE_TITLE = 'Consultations'
const RESULTS_ANCHOR = '#app-consultation-results'
const FETCH_ERROR = 'Error fetching consultations'

const fetchConsultationsOrEmpty = async (request, filters) => {
  try {
    return await fetchConsultations(request, filters)
  } catch (error) {
    request.logger.error({ err: error }, FETCH_ERROR)
    return {
      consultations: [],
      openCount: 0,
      assignees: [],
      appliedFilters: filters
    }
  }
}

const getSortQueryString = ({ sort, order }) => {
  if (!sort) {
    return ''
  }

  const params = new URLSearchParams({ sort })
  if (order) {
    params.set('order', order)
  }
  return `?${params}`
}

const getClearHref = (sortQuery) => {
  const params = new URLSearchParams(sortQuery)
  params.set('clear', 'true')
  return `${routes.CONSULTATIONS}?${params}`
}

const buildViewModel = async (request, filters, sortQuery) => {
  const now = new Date()
  const sortState = parseSortQuery(sortQuery)
  const userSession = await getUserSession(request, request.state?.userSession)
  const organisationName = userSession?.organisationName || ''

  const { consultations, openCount, assignees, appliedFilters } =
    await fetchConsultationsOrEmpty(request, filters)

  const rows = consultations.map((consultation) =>
    toConsultationViewModel(consultation, now)
  )

  return {
    openConsultationsPath: routes.CONSULTATIONS,
    openCount,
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
    clearHref: getClearHref(getSortQueryString(sortQuery)),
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

    return h.view(CONSULTATIONS_VIEW_ROUTE, {
      pageTitle: CONSULTATIONS_PAGE_TITLE,
      heading: CONSULTATIONS_PAGE_TITLE,
      ...(await buildViewModel(request, filters, { sort, order }))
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
    const payload = request.payload ?? {}
    const filters = pickFilters(payload)
    const sortQuery = { sort: payload.sort, order: payload.order }

    request.yar.set(CONSULTATIONS_FILTER_SESSION_KEY, filters)

    if (isClientSideFetchRequest(request)) {
      return h.view(CONSULTATIONS_RESULTS_VIEW_ROUTE, {
        heading: CONSULTATIONS_PAGE_TITLE,
        ...(await buildViewModel(request, filters, sortQuery))
      })
    }

    return h.redirect(
      `${routes.CONSULTATIONS}${getSortQueryString(sortQuery)}${RESULTS_ANCHOR}`
    )
  }
}

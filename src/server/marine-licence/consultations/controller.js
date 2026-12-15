import {
  buildTableHeadings,
  fetchConsultations,
  formatConsultationsForDisplay,
  getAssignSuccess,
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
  compareText,
  parseSortQuery,
  sortConsultations
} from '#src/server/marine-licence/consultations/sort.js'
import { validateConsulteeUserSession } from '#src/server/common/helpers/user-session-validators.js'
import { getUserSession } from '#src/server/common/plugins/auth/utils.js'
import {
  marineLicenceConsultationDetailsRoutes,
  routes
} from '#src/server/common/constants/routes.js'
import {
  CONSULTATIONS_ERROR_KEY,
  CONSULTATIONS_FILTER_SESSION_KEY
} from '#src/server/common/constants/cache.js'
import { errorDescriptionByFieldName } from '#src/server/common/helpers/errors.js'
import { getConsultationUsers } from '#src/server/common/helpers/marine-licence/consultation/assignable-users.js'
import { statusCodes } from '#src/server/common/constants/status-codes.js'
import { isClientSideFetchRequest } from '#src/server/common/helpers/is-client-side-fetch-request.js'
import { CONSULTATION_FILTER_SHOW } from '#src/server/common/constants/marine-licence.js'
import { consultationsFilterSchema } from '#src/server/common/validation/consultations/schema.js'

export const CONSULTATIONS_VIEW_ROUTE = 'marine-licence/consultations/index'
export const CONSULTATIONS_RESULTS_VIEW_ROUTE =
  'marine-licence/consultations/partials/fetch-response.njk'

const CONSULTATIONS_PAGE_TITLE = 'Consultations'
const RESULTS_ANCHOR = '#app-consultation-results'
const FETCH_ERROR = 'Error fetching consultations'

const getAssignErrors = (request) => {
  const errorSummary = request.yar.flash(CONSULTATIONS_ERROR_KEY)

  if (!errorSummary.length) {
    return {}
  }

  return { errorSummary, errors: errorDescriptionByFieldName(errorSummary) }
}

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

const toAssignees = (assigneeIds, users) =>
  assigneeIds
    .map((contactId) => ({ contactId, name: users[contactId] ?? '' }))
    .sort((a, b) => compareText(a.name, b.name))

const loadConsultations = async (request, filters) => {
  const userSession = await getUserSession(request, request.state?.userSession)
  const result = await fetchConsultationsOrEmpty(request, filters)
  const users = await getConsultationUsers(
    request,
    userSession?.organisationId,
    [
      ...result.consultations.map(({ assignedTo }) => assignedTo),
      ...result.assignees
    ]
  )

  return {
    ...result,
    assignees: toAssignees(result.assignees, users),
    users,
    userSession
  }
}

const buildViewModel = (
  { consultations, openCount, assignees, appliedFilters, users, userSession },
  sortQuery
) => {
  const now = new Date()
  const sortState = parseSortQuery(sortQuery)
  const organisationName = userSession?.organisationName || ''

  const rows = consultations.map((consultation) =>
    toConsultationViewModel(consultation, now, users)
  )

  return {
    openConsultationsPath: routes.CONSULTATIONS,
    assignPath:
      marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_ASSIGN,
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

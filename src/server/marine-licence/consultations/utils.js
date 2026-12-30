import { authenticatedPostRequest } from '#src/server/common/helpers/authenticated-requests.js'
import escapeHtml from 'lodash/escape.js'
import {
  apiRoutes,
  marineLicenceConsultationDetailsRoutes,
  routes
} from '#src/server/common/constants/routes.js'
import {
  CONSULTATION_STATUS,
  CONSULTATION_STATUS_CODE,
  CONSULTATION_TYPE,
  CONSULTATION_VIEW
} from '#src/server/common/constants/marine-licence.js'
import {
  getClosingCountdown,
  getClosingDate,
  getDaysUntilClosing,
  getLondonDate
} from '#src/server/marine-licence/consultations/closing-date.js'
import {
  compareText,
  SORT_COLUMN,
  SORT_ORDER
} from '#src/server/marine-licence/consultations/sort.js'
import {
  ASSIGN_ACTION,
  CONSULTATION_ASSIGN_SUCCESS_KEY,
  CONSULTATIONS_ERROR_KEY
} from '#src/server/common/constants/cache.js'
import { errorDescriptionByFieldName } from '#src/server/common/helpers/errors.js'

const DISPLAY_DATE_FORMAT = 'D MMM YYYY'
export const LONG_DATE_FORMAT = 'D MMMM YYYY'
const EMPTY_CELL = { text: '-' }

const getAssigneeName = async (user, contactId, getUsers) => {
  if (user === contactId) {
    return 'you'
  }

  const users = await getUsers()

  return users?.[user]
}

export const getAssignSuccess = async (
  request,
  { consultations = [], contactId, getUsers }
) => {
  const storedSuccessDetails = request.yar.flash(
    CONSULTATION_ASSIGN_SUCCESS_KEY
  )

  if (!storedSuccessDetails?.ids) {
    return null
  }

  const { ids, user, action, applicationReference } = storedSuccessDetails
  const projectName =
    storedSuccessDetails.projectName ??
    consultations.find(({ id }) => id === ids[0])?.projectName

  if (ids.length === 1 && !projectName) {
    return null
  }

  if (action === ASSIGN_ACTION.RESPOND) {
    return {
      count: ids.length,
      projectName,
      applicationReference,
      responded: true
    }
  }

  if (action === ASSIGN_ACTION.UNASSIGN) {
    return { count: ids.length, projectName, unassigned: true }
  }

  return {
    count: ids.length,
    projectName,
    assignee: await getAssigneeName(user, contactId, getUsers)
  }
}

export const getAssignErrors = (request) => {
  const errorSummary = request.yar.flash(CONSULTATIONS_ERROR_KEY)

  if (!errorSummary.length) {
    return {}
  }

  return { errorSummary, errors: errorDescriptionByFieldName(errorSummary) }
}

export const getConsultationsPath = (view) =>
  view === CONSULTATION_VIEW.CLOSED
    ? routes.CONSULTATIONS_CLOSED
    : routes.CONSULTATIONS

export const buildStatusNavigation = ({ openCount, closedCount, view }) => [
  {
    text: `Open (${openCount})`,
    href: routes.CONSULTATIONS,
    active: view !== CONSULTATION_VIEW.CLOSED
  },
  {
    text: `Closed (${closedCount})`,
    href: routes.CONSULTATIONS_CLOSED,
    active: view === CONSULTATION_VIEW.CLOSED
  }
]

export const fetchConsultations = async (
  request,
  filters,
  view = CONSULTATION_VIEW.OPEN
) => {
  const { payload } = await authenticatedPostRequest(
    request,
    apiRoutes.GET_CONSULTATIONS,
    { ...filters, view }
  )
  const value = payload?.value ?? {}

  return {
    consultations: value.consultations ?? [],
    openCount: value.openCount ?? 0,
    closedCount: value.closedCount ?? 0,
    assignees: value.assignees ?? [],
    appliedFilters: value.appliedFilters ?? filters
  }
}

const consultationStatusTagClasses = {
  [CONSULTATION_STATUS_CODE.RESPONSE_NEEDED]: 'govuk-tag govuk-tag--blue',
  [CONSULTATION_STATUS_CODE.NO_RESPONSE_NEEDED]: 'govuk-tag govuk-tag--grey',
  [CONSULTATION_STATUS_CODE.RESPONDED]: 'govuk-tag govuk-tag--green'
}

export const getConsultationStatusCell = (status) => {
  const label = CONSULTATION_STATUS[status]

  if (!label) {
    return EMPTY_CELL
  }

  return {
    html: `<strong class="${consultationStatusTagClasses[status]}">${label}</strong>`
  }
}

export const toConsultationViewModel = (
  consultation,
  now = new Date(),
  users = {}
) => {
  const closingDate = getClosingDate(consultation.closingDate)

  return {
    ...consultation,
    marinePlanAreas: [...(consultation.marinePlanAreas ?? [])].sort(
      compareText
    ),
    receivedDate: getLondonDate(consultation.consultationStartDate),
    closingDate,
    daysUntilClosing: getDaysUntilClosing(closingDate, now),
    assignee: users[consultation.assignedTo]
  }
}

const getApplicationNameCell = ({ id, projectName }) => ({
  html: `<a href="${marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_DETAILS.replace(
    '{marineLicenceId}',
    id
  )}" class="govuk-link govuk-link--no-visited-state">${escapeHtml(projectName)}</a>`
})

export const getMarinePlanAreaCell = ({ marinePlanAreas }) =>
  marinePlanAreas.length
    ? { html: marinePlanAreas.map(escapeHtml).join('<br>') }
    : EMPTY_CELL

export const getClosingDateCell = (
  { closingDate, consultationType, daysUntilClosing },
  { dateFormat = DISPLAY_DATE_FORMAT, showCountdown = true } = {}
) => {
  if (!closingDate) {
    return EMPTY_CELL
  }

  const formattedDate = closingDate.format(dateFormat)
  const countdown =
    showCountdown && getClosingCountdown(consultationType, daysUntilClosing)

  if (!countdown) {
    return { text: formattedDate }
  }

  return {
    html: `<div class="app-contextual-date app-contextual-date--${countdown.colour}"><strong class="app-contextual-date__date">${formattedDate}</strong><span class="app-contextual-date__label">${countdown.text}</span></div>`
  }
}

const getSelectCell = ({ id, projectName }, index) => {
  const inputId = index ? `consultationIds-${index + 1}` : 'consultationIds'

  return {
    html: [
      '<div class="govuk-checkboxes govuk-checkboxes--small">',
      '<div class="govuk-checkboxes__item">',
      `<input class="govuk-checkboxes__input" id="${inputId}" name="consultationIds" type="checkbox" value="${escapeHtml(id)}">`,
      `<label class="govuk-label govuk-checkboxes__label" for="${inputId}">`,
      `<span class="govuk-visually-hidden">Select ${escapeHtml(projectName)}</span>`,
      '</label>',
      '</div>',
      '</div>'
    ].join('')
  }
}

export const formatConsultationsForDisplay = (
  consultations,
  { showCountdown = true } = {}
) =>
  consultations.map((consultation, index) => [
    getSelectCell(consultation, index),
    getApplicationNameCell(consultation),
    { text: consultation.applicationReference || '-' },
    getMarinePlanAreaCell(consultation),
    { text: CONSULTATION_TYPE[consultation.consultationType] || '-' },
    getConsultationStatusCell(consultation.consultationStatus),
    getClosingDateCell(consultation, { showCountdown }),
    {
      text: consultation.receivedDate
        ? consultation.receivedDate.format(DISPLAY_DATE_FORMAT)
        : '-'
    },
    { text: consultation.assignee || '-' }
  ])

const TABLE_COLUMNS = [
  { text: 'Application name', sortKey: SORT_COLUMN.APPLICATION_NAME },
  { text: 'Reference', sortKey: SORT_COLUMN.REFERENCE },
  { text: 'Marine plan area', sortKey: SORT_COLUMN.MARINE_PLAN_AREA },
  { text: 'Type', sortKey: SORT_COLUMN.TYPE },
  { text: 'Status', sortKey: SORT_COLUMN.STATUS },
  { text: 'Closing date', sortKey: SORT_COLUMN.CLOSING_DATE },
  { text: 'Received', sortKey: SORT_COLUMN.RECEIVED },
  { text: 'Assigned to', sortKey: SORT_COLUMN.ASSIGNED_TO }
]

const ARIA_SORT = {
  [SORT_ORDER.ASC]: 'ascending',
  [SORT_ORDER.DESC]: 'descending'
}

const SORT_ARROW_PATHS = {
  ascending:
    '<path d="M6.5625 15.5L11 6.63125L15.4375 15.5H6.5625Z" fill="currentColor"/>',
  descending:
    '<path d="M15.4375 7L11 15.8687L6.5625 7L15.4375 7Z" fill="currentColor"/>',
  none: '<path d="M8.1875 9.5L10.9609 3.95703L13.7344 9.5H8.1875Z" fill="currentColor"/><path d="M13.7344 12.0781L10.9609 17.6211L8.1875 12.0781H13.7344Z" fill="currentColor"/>'
}

const getSortArrow = (ariaSort) =>
  `<svg width="22" height="22" focusable="false" aria-hidden="true" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">${SORT_ARROW_PATHS[ariaSort]}</svg>`

const buildSortableHeading = ({ text, sortKey }, { sort, order }, basePath) => {
  const isActive = sortKey === sort
  const nextOrder =
    isActive && order === SORT_ORDER.ASC ? SORT_ORDER.DESC : SORT_ORDER.ASC
  const ariaSort = isActive ? ARIA_SORT[order] : 'none'
  const href = escapeHtml(`${basePath}?sort=${sortKey}&order=${nextOrder}`)

  return {
    html: `<a href="${href}" class="govuk-link govuk-link--no-visited-state app-sort-link">${text}${getSortArrow(ariaSort)}</a>`,
    attributes: { 'aria-sort': ariaSort }
  }
}

const SELECT_ALL_HEADING = {
  html: '<span class="govuk-visually-hidden">Select</span>',
  attributes: { id: 'select-all' }
}

export const buildTableHeadings = (
  sortState,
  basePath = routes.CONSULTATIONS
) => [
  SELECT_ALL_HEADING,
  ...TABLE_COLUMNS.map((column) =>
    column.sortKey
      ? buildSortableHeading(column, sortState, basePath)
      : { text: column.text }
  )
]

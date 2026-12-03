import { authenticatedGetRequest } from '#src/server/common/helpers/authenticated-requests.js'
import escapeHtml from 'lodash/escape.js'
import {
  apiRoutes,
  marineLicenceConsultationDetailsRoutes,
  routes
} from '#src/server/common/constants/routes.js'
import {
  CONSULTATION_STATUS,
  CONSULTATION_STATUS_CODE,
  CONSULTATION_TYPE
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

const DISPLAY_DATE_FORMAT = 'D MMM YYYY'
const EMPTY_CELL = { text: '-' }

export const fetchConsultations = async (request) => {
  const { payload } = await authenticatedGetRequest(
    request,
    apiRoutes.GET_CONSULTATIONS
  )

  return payload?.value?.consultations ?? []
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

export const toConsultationViewModel = (consultation, now = new Date()) => {
  const closingDate = getClosingDate(
    consultation.consultationStartDate,
    consultation.duration
  )

  return {
    ...consultation,
    marinePlanAreas: [...(consultation.marinePlanAreas ?? [])].sort(
      compareText
    ),
    receivedDate: getLondonDate(consultation.consultationStartDate),
    closingDate,
    daysUntilClosing: getDaysUntilClosing(closingDate, now)
  }
}

const getApplicationNameCell = ({ id, projectName }) => ({
  html: `<a href="${marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_DETAILS.replace(
    '{marineLicenceId}',
    id
  )}" class="govuk-link govuk-link--no-visited-state">${escapeHtml(projectName)}</a>`
})

const getMarinePlanAreaCell = ({ marinePlanAreas }) =>
  marinePlanAreas.length
    ? { html: marinePlanAreas.map(escapeHtml).join('<br>') }
    : EMPTY_CELL

export const getClosingDateCell = ({
  closingDate,
  consultationType,
  daysUntilClosing
}) => {
  if (!closingDate) {
    return EMPTY_CELL
  }

  const formattedDate = closingDate.format(DISPLAY_DATE_FORMAT)
  const countdown = getClosingCountdown(consultationType, daysUntilClosing)

  if (!countdown) {
    return { text: formattedDate }
  }

  return {
    html: `<div class="app-contextual-date app-contextual-date--${countdown.colour}"><strong class="app-contextual-date__date">${formattedDate}</strong><span class="app-contextual-date__label">${countdown.text}</span></div>`
  }
}

export const formatConsultationsForDisplay = (consultations) =>
  consultations.map((consultation) => [
    getApplicationNameCell(consultation),
    { text: consultation.applicationReference || '-' },
    getMarinePlanAreaCell(consultation),
    { text: CONSULTATION_TYPE[consultation.consultationType] || '-' },
    getConsultationStatusCell(consultation.consultationStatus),
    getClosingDateCell(consultation),
    {
      text: consultation.receivedDate
        ? consultation.receivedDate.format(DISPLAY_DATE_FORMAT)
        : '-'
    },
    EMPTY_CELL
  ])

const TABLE_COLUMNS = [
  { text: 'Application name', sortKey: SORT_COLUMN.APPLICATION_NAME },
  { text: 'Reference', sortKey: SORT_COLUMN.REFERENCE },
  { text: 'Marine plan area', sortKey: SORT_COLUMN.MARINE_PLAN_AREA },
  { text: 'Type', sortKey: SORT_COLUMN.TYPE },
  { text: 'Status', sortKey: SORT_COLUMN.STATUS },
  { text: 'Closing date', sortKey: SORT_COLUMN.CLOSING_DATE },
  { text: 'Received', sortKey: SORT_COLUMN.RECEIVED },
  { text: 'Assigned to' }
]

const ARIA_SORT = {
  [SORT_ORDER.ASC]: 'ascending',
  [SORT_ORDER.DESC]: 'descending'
}

const buildSortableHeading = ({ text, sortKey }, { sort, order }) => {
  const isActive = sortKey === sort
  const nextOrder =
    isActive && order === SORT_ORDER.ASC ? SORT_ORDER.DESC : SORT_ORDER.ASC

  return {
    text,
    href: `${routes.CONSULTATIONS}?sort=${sortKey}&order=${nextOrder}`,
    ariaSort: isActive ? ARIA_SORT[order] : 'none'
  }
}

export const buildTableHeadings = (sortState) =>
  TABLE_COLUMNS.map((column) =>
    column.sortKey
      ? buildSortableHeading(column, sortState)
      : { text: column.text }
  )

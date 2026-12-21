import {
  CONSULTATION_STATUS_CODE,
  CONSULTATION_TYPE_CODE
} from '#src/server/common/constants/marine-licence.js'

export const SORT_COLUMN = {
  APPLICATION_NAME: 'applicationName',
  REFERENCE: 'reference',
  MARINE_PLAN_AREA: 'marinePlanArea',
  TYPE: 'type',
  STATUS: 'status',
  CLOSING_DATE: 'closingDate',
  RECEIVED: 'received',
  ASSIGNED_TO: 'assignedTo'
}

export const SORT_ORDER = {
  ASC: 'asc',
  DESC: 'desc'
}

export const DEFAULT_SORT = {
  sort: SORT_COLUMN.CLOSING_DATE,
  order: SORT_ORDER.ASC
}

const collator = new Intl.Collator('en', {
  numeric: true,
  sensitivity: 'base'
})

const TYPE_ORDER = [
  CONSULTATION_TYPE_CODE.REQUEST_FOR_ADVICE,
  CONSULTATION_TYPE_CODE.APPLICATION_NOTIFICATION
]

const STATUS_ORDER = [
  CONSULTATION_STATUS_CODE.RESPONSE_NEEDED,
  CONSULTATION_STATUS_CODE.NO_RESPONSE_NEEDED,
  CONSULTATION_STATUS_CODE.RESPONDED
]

const orderIndex = (order, value) => {
  const index = order.indexOf(value)
  return index === -1 ? null : index
}

export const compareText = (a, b) => collator.compare(a, b)
const compareNumber = (a, b) => a - b

const field = (getValue, compare) => ({ getValue, compare })

const FIELDS = {
  [SORT_COLUMN.APPLICATION_NAME]: field(
    (row) => row.projectName || null,
    compareText
  ),
  [SORT_COLUMN.REFERENCE]: field(
    (row) => row.applicationReference || null,
    compareText
  ),
  [SORT_COLUMN.MARINE_PLAN_AREA]: field(
    (row) => row.marinePlanAreas[0] ?? null,
    compareText
  ),
  [SORT_COLUMN.TYPE]: field(
    (row) => orderIndex(TYPE_ORDER, row.consultationType),
    compareNumber
  ),
  [SORT_COLUMN.STATUS]: field(
    (row) => orderIndex(STATUS_ORDER, row.consultationStatus),
    compareNumber
  ),
  [SORT_COLUMN.CLOSING_DATE]: field(
    (row) => row.closingDate?.valueOf() ?? null,
    compareNumber
  ),
  [SORT_COLUMN.RECEIVED]: field(
    (row) => row.receivedDate?.valueOf() ?? null,
    compareNumber
  ),
  [SORT_COLUMN.ASSIGNED_TO]: field((row) => row.assignee ?? '', compareText)
}

const compareField =
  ({ getValue, compare }, direction) =>
  (a, b) => {
    const valueA = getValue(a)
    const valueB = getValue(b)

    if (valueA === null || valueB === null) {
      return Number(valueA === null) - Number(valueB === null)
    }

    return direction * compare(valueA, valueB)
  }

const byReference = FIELDS[SORT_COLUMN.REFERENCE]
const byClosingDate = FIELDS[SORT_COLUMN.CLOSING_DATE]
const byReceived = FIELDS[SORT_COLUMN.RECEIVED]

const TIE_BREAKS = {
  [SORT_COLUMN.APPLICATION_NAME]: [byReference],
  [SORT_COLUMN.REFERENCE]: [],
  [SORT_COLUMN.MARINE_PLAN_AREA]: [byClosingDate, byReference],
  [SORT_COLUMN.TYPE]: [byClosingDate, byReference],
  [SORT_COLUMN.STATUS]: [byClosingDate, byReference],
  [SORT_COLUMN.CLOSING_DATE]: [byReceived, byReference],
  [SORT_COLUMN.RECEIVED]: [byClosingDate, byReference],
  [SORT_COLUMN.ASSIGNED_TO]: [byClosingDate, byReference]
}

export const parseSortQuery = (query = {}) => {
  const isValidColumn = Object.values(SORT_COLUMN).includes(query.sort)
  const isValidOrder = Object.values(SORT_ORDER).includes(query.order)

  if (!isValidColumn) {
    return DEFAULT_SORT
  }

  return {
    sort: query.sort,
    order: isValidOrder ? query.order : SORT_ORDER.ASC
  }
}

export const sortConsultations = (rows, { sort, order }) => {
  const direction = order === SORT_ORDER.DESC ? -1 : 1
  const comparators = [
    compareField(FIELDS[sort], direction),
    ...TIE_BREAKS[sort].map((tieBreak) => compareField(tieBreak, 1))
  ]

  return [...rows].sort((a, b) => {
    for (const comparator of comparators) {
      const result = comparator(a, b)
      if (result !== 0) {
        return result
      }
    }
    return 0
  })
}

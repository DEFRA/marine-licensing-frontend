import {
  CONSULTATION_FILTER_SHOW,
  CONSULTATION_TYPE,
  CONSULTATION_TYPE_CODE,
  MARINE_PLAN_AREAS
} from '#src/server/common/constants/marine-licence.js'
import { getFilterInputId } from '#src/server/marine-licence/consultations/filter-input-id.js'
import { CLOSING_SOON_DAYS } from '#src/server/marine-licence/consultations/closing-date.js'

const FILTER_KEYS = ['show', 'assignee', 'type', 'closingSoon', 'area']

const CLOSING_SOON_TEXT = `Closes in the next ${CLOSING_SOON_DAYS} days`

const SHOW_TEXT = {
  [CONSULTATION_FILTER_SHOW.ASSIGNED_TO_ME]: 'Assigned to me',
  [CONSULTATION_FILTER_SHOW.UNASSIGNED]: 'Unassigned',
  [CONSULTATION_FILTER_SHOW.ASSIGNED_TO_SOMEONE_ELSE]:
    'Assigned to someone else'
}

export const pickFilters = (source) =>
  Object.fromEntries(
    FILTER_KEYS.filter((key) => source[key] !== undefined).map((key) => [
      key,
      source[key]
    ])
  )

const toItem = (name, value, text, selected = []) => ({
  value,
  text,
  id: getFilterInputId(name, value),
  checked: selected.includes(value)
})

const toTag = (field, value, text) => ({
  text,
  href: `#${getFilterInputId(field, value)}`
})

export const getShowOptions = (show, organisationName, hasOtherAssignees) => {
  const selected = [show || CONSULTATION_FILTER_SHOW.ALL]
  const values = [
    CONSULTATION_FILTER_SHOW.ASSIGNED_TO_ME,
    CONSULTATION_FILTER_SHOW.UNASSIGNED,
    ...(hasOtherAssignees
      ? [CONSULTATION_FILTER_SHOW.ASSIGNED_TO_SOMEONE_ELSE]
      : [])
  ]

  return [
    toItem(
      'show',
      CONSULTATION_FILTER_SHOW.ALL,
      `All ${organisationName} consultations`,
      selected
    ),
    ...values.map((value) => toItem('show', value, SHOW_TEXT[value], selected))
  ]
}

export const getTypeOptions = (type = []) =>
  [
    CONSULTATION_TYPE_CODE.REQUEST_FOR_ADVICE,
    CONSULTATION_TYPE_CODE.APPLICATION_NOTIFICATION
  ].map((code) => toItem('type', code, CONSULTATION_TYPE[code], type))

export const getClosingSoonOptions = (closingSoon) => [
  toItem('closingSoon', 'true', CLOSING_SOON_TEXT, closingSoon ? ['true'] : [])
]

export const getAreaOptions = (area = []) =>
  MARINE_PLAN_AREAS.map((name) => toItem('area', name, name, area))

export const getAssigneeOptions = (assignees, assignee = []) =>
  assignees.map(({ contactId, name }) =>
    toItem('assignee', contactId, name, assignee)
  )

const getSelectedAssignees = (assignees, assignee = []) =>
  assignees.filter(({ contactId }) => assignee.includes(contactId))

const getAssignedToTags = ({ show, assignee }, assignees) => {
  if (!show || show === CONSULTATION_FILTER_SHOW.ALL) {
    return []
  }

  const selected = getSelectedAssignees(assignees, assignee)

  if (
    show === CONSULTATION_FILTER_SHOW.ASSIGNED_TO_SOMEONE_ELSE &&
    selected.length
  ) {
    return selected.map(({ contactId, name }) =>
      toTag('assignee', contactId, name)
    )
  }

  return [toTag('show', show, SHOW_TEXT[show])]
}

const category = (text, items) =>
  items.length ? [{ heading: { text }, items }] : []

export const getFilterCategories = (filters, assignees) => [
  ...category('Assigned to', getAssignedToTags(filters, assignees)),
  ...category(
    'Type',
    getTypeOptions(filters.type)
      .filter(({ checked }) => checked)
      .map(({ value, text }) => toTag('type', value, text))
  ),
  ...category(
    'Closing date',
    filters.closingSoon ? [toTag('closingSoon', 'true', CLOSING_SOON_TEXT)] : []
  ),
  ...category(
    'Marine plan areas',
    (filters.area ?? []).map((name) => toTag('area', name, name))
  )
]

const getCaptionScope = ({ show, assignee }, organisationName, assignees) => {
  if (show === CONSULTATION_FILTER_SHOW.ASSIGNED_TO_ME) {
    return 'Consultations assigned to me'
  }

  if (show === CONSULTATION_FILTER_SHOW.UNASSIGNED) {
    return 'Unassigned consultations'
  }

  if (show === CONSULTATION_FILTER_SHOW.ASSIGNED_TO_SOMEONE_ELSE) {
    const names = getSelectedAssignees(assignees, assignee).map(
      ({ name }) => name
    )
    return `Consultations assigned to ${names.length ? names.join(', ') : 'someone else'}`
  }

  return `All ${organisationName} consultations`
}

export const getResultsCaption = (
  count,
  filters,
  organisationName,
  assignees
) =>
  `${count} result${count === 1 ? '' : 's'} found in '${getCaptionScope(filters, organisationName, assignees)}'`

export const isAnyFilterApplied = ({ show, type, closingSoon, area }) =>
  Boolean(
    (show && show !== CONSULTATION_FILTER_SHOW.ALL) ||
    type?.length ||
    closingSoon ||
    area?.length
  )

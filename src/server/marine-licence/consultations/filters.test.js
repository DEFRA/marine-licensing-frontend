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
} from './filters.js'
import { getFilterInputId } from '#src/server/common/helpers/filter-input-id.js'

const SAM = { contactId: 'sam-id', name: 'Sam Evans' }
const ALEX = { contactId: 'alex-id', name: 'Alex Williams' }
const assignees = [ALEX, SAM]

describe('#pickFilters', () => {
  test('keeps only the filter fields that are set', () => {
    expect(
      pickFilters({
        show: 'unassigned',
        type: ['REQUEST_FOR_ADVICE'],
        sort: 'reference',
        order: 'desc',
        csrfToken: 'x',
        area: undefined
      })
    ).toEqual({ show: 'unassigned', type: ['REQUEST_FOR_ADVICE'] })
  })

  test('returns an empty object when there is no payload', () => {
    expect(pickFilters()).toEqual({})
  })
})

describe('#getShowOptions', () => {
  test('defaults to All and leaves out "Assigned to someone else" when nobody else has consultations', () => {
    expect(getShowOptions(undefined, 'Natural England', false)).toEqual([
      {
        value: 'all-consultations',
        text: 'All Natural England consultations',
        id: 'filter-show-all-consultations',
        checked: true
      },
      {
        value: 'assigned-to-me',
        text: 'Assigned to me',
        id: 'filter-show-assigned-to-me',
        checked: false
      },
      {
        value: 'unassigned',
        text: 'Unassigned',
        id: 'filter-show-unassigned',
        checked: false
      }
    ])
  })

  test('adds "Assigned to someone else" when others have consultations and checks the chosen option', () => {
    const options = getShowOptions(
      'assigned-to-someone-else',
      'Natural England',
      true
    )

    expect(options.at(-1)).toEqual({
      value: 'assigned-to-someone-else',
      text: 'Assigned to someone else',
      id: 'filter-show-assigned-to-someone-else',
      checked: true
    })
    expect(options.filter(({ checked }) => checked)).toHaveLength(1)
  })
})

describe('option builders', () => {
  test('type options are static and tick the selected types', () => {
    expect(getTypeOptions(['APPLICATION_NOTIFICATION'])).toEqual([
      {
        value: 'REQUEST_FOR_ADVICE',
        text: 'Request for advice',
        id: 'filter-type-request-for-advice',
        checked: false
      },
      {
        value: 'APPLICATION_NOTIFICATION',
        text: 'Application notification',
        id: 'filter-type-application-notification',
        checked: true
      }
    ])
  })

  test('closing date option uses the prototype wording', () => {
    expect(getClosingSoonOptions(true)).toEqual([
      {
        value: 'true',
        text: 'Closes in the next 7 days',
        id: 'filter-closingSoon-true',
        checked: true
      }
    ])
    expect(getClosingSoonOptions(undefined)[0].checked).toBe(false)
  })

  test('area options list all 12 areas in order and tick the selected ones', () => {
    const options = getAreaOptions(['South Inshore'])

    expect(options.map(({ text }) => text)).toEqual([
      'East Inshore',
      'East Offshore',
      'North East Inshore',
      'North East Offshore',
      'North West Inshore',
      'North West Offshore',
      'South East Inshore',
      'South East Offshore',
      'South Inshore',
      'South Offshore',
      'South West Inshore',
      'South West Offshore'
    ])
    expect(options.filter(({ checked }) => checked)).toEqual([
      {
        value: 'South Inshore',
        text: 'South Inshore',
        id: 'filter-area-south-inshore',
        checked: true
      }
    ])
  })

  test('assignee options keep the order given and tick the selected people', () => {
    expect(getAssigneeOptions(assignees, ['sam-id'])).toEqual([
      {
        value: 'alex-id',
        text: 'Alex Williams',
        id: 'filter-assignee-alex-id',
        checked: false
      },
      {
        value: 'sam-id',
        text: 'Sam Evans',
        id: 'filter-assignee-sam-id',
        checked: true
      }
    ])
  })
})

describe('#getFilterCategories', () => {
  const tag = (field, value, text) => ({
    text,
    href: `#${getFilterInputId(field, value)}`
  })

  test.each([
    ['assigned-to-me', 'Assigned to me'],
    ['unassigned', 'Unassigned'],
    ['assigned-to-someone-else', 'Assigned to someone else']
  ])('show=%s has one "%s" tag under Assigned to', (show, text) => {
    expect(getFilterCategories({ show }, assignees)).toEqual([
      { heading: { text: 'Assigned to' }, items: [tag('show', show, text)] }
    ])
  })

  test('assigned to someone else with names has one tag per name, in list order', () => {
    expect(
      getFilterCategories(
        {
          show: 'assigned-to-someone-else',
          assignee: ['sam-id', 'alex-id']
        },
        assignees
      )
    ).toEqual([
      {
        heading: { text: 'Assigned to' },
        items: [
          tag('assignee', 'alex-id', 'Alex Williams'),
          tag('assignee', 'sam-id', 'Sam Evans')
        ]
      }
    ])
  })

  test('shows every heading in order when every section is set', () => {
    const categories = getFilterCategories(
      {
        show: 'unassigned',
        type: ['REQUEST_FOR_ADVICE', 'APPLICATION_NOTIFICATION'],
        closingSoon: true,
        area: ['South Inshore', 'East Offshore']
      },
      assignees
    )

    expect(categories).toEqual([
      {
        heading: { text: 'Assigned to' },
        items: [tag('show', 'unassigned', 'Unassigned')]
      },
      {
        heading: { text: 'Type' },
        items: [
          tag('type', 'REQUEST_FOR_ADVICE', 'Request for advice'),
          tag('type', 'APPLICATION_NOTIFICATION', 'Application notification')
        ]
      },
      {
        heading: { text: 'Closing date' },
        items: [tag('closingSoon', 'true', 'Closes in the next 7 days')]
      },
      {
        heading: { text: 'Marine plan areas' },
        items: [
          tag('area', 'South Inshore', 'South Inshore'),
          tag('area', 'East Offshore', 'East Offshore')
        ]
      }
    ])
  })

  test.each([
    [{}, []],
    [{ show: 'all-consultations' }, []],
    [{ type: ['REQUEST_FOR_ADVICE'] }, ['Type']],
    [{ closingSoon: true }, ['Closing date']],
    [{ area: ['South Inshore'] }, ['Marine plan areas']],
    [{ type: [], area: [], closingSoon: false }, []]
  ])('%j shows only the headings %j', (filters, headings) => {
    expect(
      getFilterCategories(filters, assignees).map(({ heading }) => heading.text)
    ).toEqual(headings)
  })
})

describe('#getResultsCaption', () => {
  test.each([
    [{}, "10 results found in 'All Natural England consultations'"],
    [
      { show: 'all-consultations' },
      "10 results found in 'All Natural England consultations'"
    ],
    [
      { show: 'assigned-to-me' },
      "10 results found in 'Consultations assigned to me'"
    ],
    [{ show: 'unassigned' }, "10 results found in 'Unassigned consultations'"],
    [
      { show: 'assigned-to-someone-else' },
      "10 results found in 'Consultations assigned to someone else'"
    ],
    [
      {
        show: 'assigned-to-someone-else',
        assignee: ['sam-id', 'alex-id']
      },
      "10 results found in 'Consultations assigned to Alex Williams, Sam Evans'"
    ]
  ])('%j', (filters, expected) => {
    expect(getResultsCaption(10, filters, 'Natural England', assignees)).toBe(
      expected
    )
  })

  test('uses "result" when there is exactly one', () => {
    expect(getResultsCaption(1, {}, 'Natural England', assignees)).toBe(
      "1 result found in 'All Natural England consultations'"
    )
  })

  test('ignores type, closing date and area', () => {
    expect(
      getResultsCaption(
        3,
        {
          type: ['REQUEST_FOR_ADVICE'],
          closingSoon: true,
          area: ['East Inshore']
        },
        'Natural England',
        assignees
      )
    ).toBe("3 results found in 'All Natural England consultations'")
  })
})

describe('#isAnyFilterApplied', () => {
  test.each([
    [{}, false],
    [{ show: 'all-consultations' }, false],
    [{ type: [], area: [] }, false],
    [{ show: 'unassigned' }, true],
    [{ type: ['REQUEST_FOR_ADVICE'] }, true],
    [{ closingSoon: true }, true],
    [{ area: ['East Inshore'] }, true]
  ])('%j is %s', (filters, expected) => {
    expect(isAnyFilterApplied(filters)).toBe(expected)
  })
})

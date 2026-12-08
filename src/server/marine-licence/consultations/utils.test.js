import { vi } from 'vitest'
import {
  buildTableHeadings,
  fetchConsultations,
  formatConsultationsForDisplay,
  getClosingDateCell,
  getConsultationStatusCell,
  toConsultationViewModel
} from './utils.js'
import {
  apiRoutes,
  marineLicenceConsultationDetailsRoutes
} from '#src/server/common/constants/routes.js'
import { authenticatedPostRequest } from '#src/server/common/helpers/authenticated-requests.js'
import {
  createMockConsultation,
  mockConsultations
} from '#src/server/test-helpers/mocks/marine-licence-mocks.js'

vi.mock('~/src/server/common/helpers/authenticated-requests.js')

const NOW = new Date('2026-11-20T10:00:00.000Z')

const display = (overrides) =>
  formatConsultationsForDisplay([
    toConsultationViewModel(createMockConsultation('10001', overrides), NOW)
  ])[0]

describe('#fetchConsultations', () => {
  const request = {}
  const filters = { show: 'unassigned' }

  test('Should post the filters and return the value', async () => {
    const value = {
      consultations: mockConsultations,
      openCount: 4,
      assignees: [{ contactId: 'a', name: 'Alex' }],
      appliedFilters: filters
    }
    vi.mocked(authenticatedPostRequest).mockResolvedValueOnce({
      payload: { value }
    })

    const result = await fetchConsultations(request, filters)

    expect(authenticatedPostRequest).toHaveBeenCalledWith(
      request,
      apiRoutes.GET_CONSULTATIONS,
      filters
    )
    expect(result).toEqual(value)
  })

  test('Should fall back to empty values and the requested filters when there is no value', async () => {
    vi.mocked(authenticatedPostRequest).mockResolvedValueOnce({ payload: {} })

    expect(await fetchConsultations(request, filters)).toEqual({
      consultations: [],
      openCount: 0,
      assignees: [],
      appliedFilters: filters
    })
  })

  test('Should post an empty filter object by default', async () => {
    vi.mocked(authenticatedPostRequest).mockResolvedValueOnce({ payload: {} })

    await fetchConsultations(request)

    expect(authenticatedPostRequest).toHaveBeenCalledWith(
      request,
      apiRoutes.GET_CONSULTATIONS,
      {}
    )
  })
})

describe('#toConsultationViewModel', () => {
  test('Should work out the received date, closing date and days left', () => {
    const result = toConsultationViewModel(createMockConsultation(), NOW)

    expect(result.receivedDate.format('YYYY-MM-DD')).toBe('2026-11-06')
    expect(result.closingDate.format('YYYY-MM-DD')).toBe('2026-11-20')
    expect(result.daysUntilClosing).toBe(0)
  })

  test('Should sort marine plan areas alphabetically without changing the input', () => {
    const areas = ['South West inshore', 'South East inshore', 'south inshore']
    const result = toConsultationViewModel(
      createMockConsultation('10001', { marinePlanAreas: areas }),
      NOW
    )

    expect(result.marinePlanAreas).toEqual([
      'South East inshore',
      'south inshore',
      'South West inshore'
    ])
    expect(areas[0]).toBe('South West inshore')
  })

  test('Should leave the closing date empty when there is no daysToRespondForConsultees', () => {
    const result = toConsultationViewModel(
      createMockConsultation('10001', {
        daysToRespondForConsultees: undefined
      }),
      NOW
    )

    expect(result.closingDate).toBeNull()
    expect(result.daysUntilClosing).toBeNull()
  })

  test('Should default marine plan areas to an empty list', () => {
    expect(
      toConsultationViewModel(
        createMockConsultation('10001', { marinePlanAreas: undefined }),
        NOW
      ).marinePlanAreas
    ).toEqual([])
  })
})

describe('#formatConsultationsForDisplay', () => {
  test('Should format every column in screenshot order', () => {
    const expectedLink =
      marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_DETAILS.replace(
        '{marineLicenceId}',
        'id-10001'
      )

    expect(
      display({ marinePlanAreas: ['South West inshore', 'South inshore'] })
    ).toEqual([
      {
        html: `<a href="${expectedLink}" class="govuk-link govuk-link--no-visited-state">Project 10001</a>`
      },
      { text: 'MLA/2026/10001' },
      { html: 'South inshore<br>South West inshore' },
      { text: 'Request for advice' },
      {
        html: '<strong class="govuk-tag govuk-tag--blue">Response needed</strong>'
      },
      {
        html: '<div class="app-contextual-date app-contextual-date--red"><strong class="app-contextual-date__date">20 Nov 2026</strong><span class="app-contextual-date__label">Closes today</span></div>'
      },
      { text: '6 Nov 2026' },
      { text: '-' }
    ])
  })

  test('Should show the assignee name in the Assigned to column', () => {
    expect(
      display({ assignedTo: { contactId: 'a', name: 'Jordan Lee' } }).at(-1)
    ).toEqual({ text: 'Jordan Lee' })
  })

  test('Should show placeholders when optional fields are missing', () => {
    const [cells] = formatConsultationsForDisplay([
      toConsultationViewModel(
        { id: 'test-id', projectName: 'Test Project' },
        NOW
      )
    ])

    expect(cells.slice(1)).toEqual([
      { text: '-' },
      { text: '-' },
      { text: '-' },
      { text: '-' },
      { text: '-' },
      { text: '-' },
      { text: '-' }
    ])
  })

  test('Should escape the project name and marine plan areas', () => {
    const [nameCell, , areaCell] = display({
      projectName: '<script>alert(1)</script>',
      marinePlanAreas: ['<b>Area</b>']
    })

    expect(nameCell.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(nameCell.html).not.toContain('<script>')
    expect(areaCell.html).toBe('&lt;b&gt;Area&lt;/b&gt;')
  })
})

describe('#getClosingDateCell', () => {
  const cellFor = (overrides) =>
    getClosingDateCell(
      toConsultationViewModel(createMockConsultation('10001', overrides), NOW)
    )

  test('Should show a plain date for a Request for advice more than 7 days away', () => {
    expect(
      cellFor({ consultationStartDate: '2026-11-15T09:00:00.000Z' })
    ).toEqual({ text: '29 Nov 2026' })
  })

  test('Should show an orange countdown 3 to 7 days away', () => {
    expect(
      cellFor({ consultationStartDate: '2026-11-13T09:00:00.000Z' }).html
    ).toBe(
      '<div class="app-contextual-date app-contextual-date--orange"><strong class="app-contextual-date__date">27 Nov 2026</strong><span class="app-contextual-date__label">Closes in 7 days</span></div>'
    )
  })

  test('Should show a placeholder when there is no closing date', () => {
    expect(cellFor({ daysToRespondForConsultees: null })).toEqual({ text: '-' })
  })
})

describe('#buildTableHeadings', () => {
  const sortLink = (heading) => {
    const href = /href="([^"]+)"/.exec(heading.html)?.[1]
    return href?.replaceAll('&amp;', '&')
  }

  test('Should link sortable columns and mark only the active one', () => {
    const headings = buildTableHeadings({ sort: 'closingDate', order: 'asc' })
    const link = (sort, order) => `/consultations?sort=${sort}&order=${order}`

    expect(headings.map(sortLink)).toEqual([
      link('applicationName', 'asc'),
      link('reference', 'asc'),
      link('marinePlanArea', 'asc'),
      link('type', 'asc'),
      link('status', 'asc'),
      link('closingDate', 'desc'),
      link('received', 'asc'),
      undefined
    ])
    expect(
      headings.map((heading) => heading.attributes?.['aria-sort'])
    ).toEqual([
      'none',
      'none',
      'none',
      'none',
      'none',
      'ascending',
      'none',
      undefined
    ])
  })

  test('Should show the column name and a hidden sort arrow in the link', () => {
    const [applicationName] = buildTableHeadings({
      sort: 'closingDate',
      order: 'asc'
    })

    expect(applicationName.html).toMatch(
      /^<a href="[^"]+" class="govuk-link govuk-link--no-visited-state app-sort-link">Application name<svg [^>]*aria-hidden="true"[^>]*>.*<\/svg><\/a>$/
    )
  })

  test('Should link the active column back to ascending when it is descending', () => {
    const headings = buildTableHeadings({ sort: 'reference', order: 'desc' })

    expect(sortLink(headings[1])).toBe(
      '/consultations?sort=reference&order=asc'
    )
    expect(headings[1].attributes).toEqual({ 'aria-sort': 'descending' })
  })

  test('Should not make Assigned to sortable', () => {
    const headings = buildTableHeadings({ sort: 'closingDate', order: 'asc' })

    expect(headings.at(-1)).toEqual({ text: 'Assigned to' })
  })
})

describe('#getConsultationStatusCell', () => {
  test.each([
    [
      'RESPONSE_NEEDED',
      {
        html: '<strong class="govuk-tag govuk-tag--blue">Response needed</strong>'
      }
    ],
    [
      'NO_RESPONSE_NEEDED',
      {
        html: '<strong class="govuk-tag govuk-tag--grey">For information</strong>'
      }
    ],
    [
      'RESPONDED',
      { html: '<strong class="govuk-tag govuk-tag--green">Responded</strong>' }
    ],
    ['UNKNOWN', { text: '-' }]
  ])('Should render %s as %o', (status, expected) => {
    expect(getConsultationStatusCell(status)).toEqual(expected)
  })
})

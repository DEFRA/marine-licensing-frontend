import { vi } from 'vitest'
import {
  buildStatusNavigation,
  buildTableHeadings,
  fetchConsultations,
  getAssignErrors,
  getConsultationsPath,
  formatConsultationsForDisplay,
  getClosingDateCell,
  getAssignSuccess,
  getConsultationStatusCell,
  toConsultationViewModel
} from './utils.js'
import {
  apiRoutes,
  marineLicenceConsultationDetailsRoutes
} from '#src/server/common/constants/routes.js'
import { authenticatedPostRequest } from '#src/server/common/helpers/authenticated-requests.js'
import { createMockRequest } from '#src/server/test-helpers/mocks/helpers.js'
import {
  ASSIGN_ACTION,
  CONSULTATION_ASSIGN_SUCCESS_KEY,
  CONSULTATIONS_ERROR_KEY
} from '#src/server/common/constants/cache.js'
import {
  createMockConsultation,
  mockAssignableUsers,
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
      closedCount: 3,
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
      { ...filters, view: 'open' }
    )
    expect(result).toEqual(value)
  })

  test('Should post the requested view', async () => {
    vi.mocked(authenticatedPostRequest).mockResolvedValueOnce({ payload: {} })

    await fetchConsultations(request, {}, 'closed')

    expect(authenticatedPostRequest).toHaveBeenCalledWith(
      request,
      apiRoutes.GET_CONSULTATIONS,
      { view: 'closed' }
    )
  })

  test('Should fall back to empty values and the requested filters when there is no value', async () => {
    vi.mocked(authenticatedPostRequest).mockResolvedValueOnce({ payload: {} })

    expect(await fetchConsultations(request, filters)).toEqual({
      consultations: [],
      openCount: 0,
      closedCount: 0,
      assignees: [],
      appliedFilters: filters
    })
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

  test('Should leave the closing date empty when there is no closingDate', () => {
    const result = toConsultationViewModel(
      createMockConsultation('10001', { closingDate: null }),
      NOW
    )

    expect(result.closingDate).toBeNull()
    expect(result.daysUntilClosing).toBeNull()
  })

  test('Should look up the assignee name from the users', () => {
    const users = { 'user-1': 'Casey Consultee' }

    expect(
      toConsultationViewModel(
        createMockConsultation('10001', { assignedTo: 'user-1' }),
        NOW,
        users
      ).assignee
    ).toBe('Casey Consultee')
    expect(
      toConsultationViewModel(
        createMockConsultation('10001', { assignedTo: 'user-2' }),
        NOW,
        users
      ).assignee
    ).toBeUndefined()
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
        html: '<div class="govuk-checkboxes govuk-checkboxes--small"><div class="govuk-checkboxes__item"><input class="govuk-checkboxes__input" id="consultationIds" name="consultationIds" type="checkbox" value="id-10001"><label class="govuk-label govuk-checkboxes__label" for="consultationIds"><span class="govuk-visually-hidden">Select Project 10001</span></label></div></div>'
      },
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

  test('Should show the assignee name in the last column', () => {
    const [cells] = formatConsultationsForDisplay([
      toConsultationViewModel(
        createMockConsultation('10001', { assignedTo: 'user-1' }),
        NOW,
        { 'user-1': 'Casey Consultee' }
      )
    ])

    expect(cells.at(-1)).toEqual({ text: 'Casey Consultee' })
  })

  test('Should show placeholders when optional fields are missing', () => {
    const [cells] = formatConsultationsForDisplay([
      toConsultationViewModel(
        { id: 'test-id', projectName: 'Test Project' },
        NOW
      )
    ])

    expect(cells.slice(2)).toEqual([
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
    const [selectCell, nameCell, , areaCell] = display({
      projectName: '<script>alert(1)</script>',
      marinePlanAreas: ['<b>Area</b>']
    })

    expect(nameCell.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(nameCell.html).not.toContain('<script>')
    expect(areaCell.html).toBe('&lt;b&gt;Area&lt;/b&gt;')
    expect(selectCell.html).toContain(
      'Select &lt;script&gt;alert(1)&lt;/script&gt;'
    )
  })

  test('Should give each row checkbox a unique id, using consultationIds for the first', () => {
    const rows = formatConsultationsForDisplay(
      ['10001', '10002'].map((ref) =>
        toConsultationViewModel(createMockConsultation(ref), NOW)
      )
    )

    expect(rows[0][0].html).toContain('id="consultationIds"')
    expect(rows[1][0].html).toContain('id="consultationIds-2"')
    expect(rows[1][0].html).toContain('value="id-10002"')
  })
})

describe('#getClosingDateCell', () => {
  const cellFor = (overrides) =>
    getClosingDateCell(
      toConsultationViewModel(createMockConsultation('10001', overrides), NOW)
    )

  test('Should show a plain date for a Request for advice more than 7 days away', () => {
    expect(cellFor({ closingDate: '2026-11-29T00:00:00.000Z' })).toEqual({
      text: '29 Nov 2026'
    })
  })

  test('Should show an orange countdown 3 to 7 days away', () => {
    expect(cellFor({ closingDate: '2026-11-27T00:00:00.000Z' }).html).toBe(
      '<div class="app-contextual-date app-contextual-date--orange"><strong class="app-contextual-date__date">27 Nov 2026</strong><span class="app-contextual-date__label">Closes in 7 days</span></div>'
    )
  })

  test('Should show a placeholder when there is no closing date', () => {
    expect(cellFor({ closingDate: null })).toEqual({ text: '-' })
  })

  test('Should show a plain date without the countdown when it is turned off', () => {
    const row = toConsultationViewModel(
      createMockConsultation('10001', {
        closingDate: '2026-11-21T00:00:00.000Z'
      }),
      NOW
    )

    expect(getClosingDateCell(row, { showCountdown: false })).toEqual({
      text: '21 Nov 2026'
    })
  })

  test('Should format the date as asked', () => {
    const row = toConsultationViewModel(
      createMockConsultation('10001', {
        closingDate: '2026-11-29T00:00:00.000Z'
      }),
      NOW
    )

    expect(getClosingDateCell(row, { dateFormat: 'D MMMM YYYY' })).toEqual({
      text: '29 November 2026'
    })
  })
})

describe('#formatConsultationsForDisplay without the countdown', () => {
  test('Should show a plain closing date for a request for advice closing tomorrow', () => {
    const [row] = formatConsultationsForDisplay(
      [
        toConsultationViewModel(
          createMockConsultation('10001', {
            closingDate: '2026-11-21T00:00:00.000Z'
          }),
          NOW
        )
      ],
      { showCountdown: false }
    )

    expect(row[6]).toEqual({ text: '21 Nov 2026' })
  })
})

describe('#buildStatusNavigation', () => {
  test.each([
    ['open', true, false],
    ['closed', false, true]
  ])(
    'Should link to both dashboards with the %s one active',
    (view, openActive, closedActive) => {
      expect(
        buildStatusNavigation({ openCount: 7, closedCount: 4, view })
      ).toEqual([
        { text: 'Open (7)', href: '/consultations', active: openActive },
        {
          text: 'Closed (4)',
          href: '/consultations/closed',
          active: closedActive
        }
      ])
    }
  )
})

describe('#getConsultationsPath', () => {
  test.each([
    ['open', '/consultations'],
    ['closed', '/consultations/closed'],
    [undefined, '/consultations']
  ])('Should return the %s dashboard path', (view, path) => {
    expect(getConsultationsPath(view)).toBe(path)
  })
})

describe('#getAssignErrors', () => {
  test('Should return nothing when no error was flashed', () => {
    const request = createMockRequest()
    request.yar.flash.mockReturnValue([])

    expect(getAssignErrors(request)).toEqual({})
  })

  test('Should return the flashed error summary and the errors by field', () => {
    const error = {
      field: 'consultationIds',
      href: '#consultationIds',
      text: 'Select one'
    }
    const request = createMockRequest()
    request.yar.flash.mockReturnValue([error])

    expect(getAssignErrors(request)).toEqual({
      errorSummary: [error],
      errors: { consultationIds: error }
    })
    expect(request.yar.flash).toHaveBeenCalledWith(CONSULTATIONS_ERROR_KEY)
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
      undefined,
      link('applicationName', 'asc'),
      link('reference', 'asc'),
      link('marinePlanArea', 'asc'),
      link('type', 'asc'),
      link('status', 'asc'),
      link('closingDate', 'desc'),
      link('received', 'asc'),
      link('assignedTo', 'asc')
    ])
    expect(
      headings.map((heading) => heading.attributes?.['aria-sort'])
    ).toEqual([
      undefined,
      'none',
      'none',
      'none',
      'none',
      'none',
      'ascending',
      'none',
      'none'
    ])
  })

  test('Should show the column name and a hidden sort arrow in the link', () => {
    const [, applicationName] = buildTableHeadings({
      sort: 'closingDate',
      order: 'asc'
    })

    expect(applicationName.html).toMatch(
      /^<a href="[^"]+" class="govuk-link govuk-link--no-visited-state app-sort-link">Application name<svg [^>]*aria-hidden="true"[^>]*>.*<\/svg><\/a>$/
    )
  })

  test('Should link the active column back to ascending when it is descending', () => {
    const headings = buildTableHeadings({ sort: 'reference', order: 'desc' })

    expect(sortLink(headings[2])).toBe(
      '/consultations?sort=reference&order=asc'
    )
    expect(headings[2].attributes).toEqual({ 'aria-sort': 'descending' })
  })

  test('Should link sort headings to the given dashboard', () => {
    const headings = buildTableHeadings(
      { sort: 'closingDate', order: 'asc' },
      '/consultations/closed'
    )

    expect(sortLink(headings[1])).toBe(
      '/consultations/closed?sort=applicationName&order=asc'
    )
  })

  test('Should start with a select all column for the MOJ multi select', () => {
    const [selectAll] = buildTableHeadings({
      sort: 'closingDate',
      order: 'asc'
    })

    expect(selectAll).toEqual({
      html: '<span class="govuk-visually-hidden">Select</span>',
      attributes: { id: 'select-all' }
    })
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

describe('#getAssignSuccess', () => {
  const [contactId, otherUserId] = Object.keys(mockAssignableUsers)
  const [firstConsultation, secondConsultation] = mockConsultations
  const getUsers = vi.fn()
  const options = { consultations: mockConsultations, contactId, getUsers }

  beforeEach(() => {
    getUsers.mockResolvedValue(mockAssignableUsers)
  })

  test('names the project and "you" without looking up users', async () => {
    const request = createMockRequest()
    request.yar.flash.mockReturnValue({
      ids: [firstConsultation.id],
      user: contactId,
      projectName: firstConsultation.projectName
    })

    expect(await getAssignSuccess(request, options)).toEqual({
      count: 1,
      projectName: firstConsultation.projectName,
      assignee: 'you'
    })
    expect(request.yar.flash).toHaveBeenCalledWith(
      CONSULTATION_ASSIGN_SUCCESS_KEY
    )
    expect(getUsers).not.toHaveBeenCalled()
  })

  test('uses the cached name when assigned to someone else', async () => {
    const request = createMockRequest()
    request.yar.flash.mockReturnValue({
      ids: [firstConsultation.id],
      user: otherUserId,
      projectName: firstConsultation.projectName
    })

    const { assignee } = await getAssignSuccess(request, options)

    expect(assignee).toBe(mockAssignableUsers[otherUserId])
  })

  test('gives a count for more than one consultation', async () => {
    const request = createMockRequest()
    request.yar.flash.mockReturnValue({
      ids: [firstConsultation.id, secondConsultation.id],
      user: contactId
    })

    expect(await getAssignSuccess(request, options)).toMatchObject({
      count: 2,
      assignee: 'you'
    })
  })

  test('marks the success as unassigned without looking up users', async () => {
    const request = createMockRequest()
    request.yar.flash.mockReturnValue({
      ids: [firstConsultation.id],
      user: null,
      action: ASSIGN_ACTION.UNASSIGN
    })

    expect(await getAssignSuccess(request, options)).toEqual({
      count: 1,
      projectName: firstConsultation.projectName,
      unassigned: true
    })
    expect(getUsers).not.toHaveBeenCalled()
  })

  test('marks the success as responded without looking up users', async () => {
    const request = createMockRequest()
    request.yar.flash.mockReturnValue({
      ids: [firstConsultation.id],
      action: ASSIGN_ACTION.RESPOND,
      projectName: firstConsultation.projectName,
      applicationReference: firstConsultation.applicationReference
    })

    expect(await getAssignSuccess(request, options)).toEqual({
      count: 1,
      projectName: firstConsultation.projectName,
      applicationReference: firstConsultation.applicationReference,
      responded: true
    })
    expect(getUsers).not.toHaveBeenCalled()
  })

  test('returns null without looking up users when there is no cache', async () => {
    const request = createMockRequest()
    request.yar.flash.mockReturnValue([])

    expect(await getAssignSuccess(request, options)).toBeNull()
    expect(getUsers).not.toHaveBeenCalled()
  })

  test('falls back to the listed consultation when no project name is stored', async () => {
    const request = createMockRequest()
    request.yar.flash.mockReturnValue({
      ids: [firstConsultation.id],
      user: contactId
    })

    expect(await getAssignSuccess(request, options)).toMatchObject({
      projectName: firstConsultation.projectName
    })
  })

  test('returns null when the single assignment has no stored or listed project name', async () => {
    const request = createMockRequest()
    request.yar.flash.mockReturnValue({ ids: ['unknown-id'], user: contactId })

    expect(await getAssignSuccess(request, options)).toBeNull()
  })
})

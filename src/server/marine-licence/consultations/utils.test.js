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
import { authenticatedGetRequest } from '#src/server/common/helpers/authenticated-requests.js'
import { mockConsultations } from '#src/server/test-helpers/mocks/marine-licence-mocks.js'

vi.mock('~/src/server/common/helpers/authenticated-requests.js')

const NOW = new Date('2026-11-20T10:00:00.000Z')

const consultation = (overrides = {}) => ({
  id: 'test-consultation-id',
  projectName: 'Test Project',
  applicationReference: 'MLA/2026/10001',
  marinePlanAreas: ['South inshore'],
  consultationType: 'REQUEST_FOR_ADVICE',
  consultationStatus: 'RESPONSE_NEEDED',
  consultationStartDate: '2026-11-06T09:00:00.000Z',
  duration: 14,
  ...overrides
})

const display = (overrides) =>
  formatConsultationsForDisplay([
    toConsultationViewModel(consultation(overrides), NOW)
  ])[0]

describe('#fetchConsultations', () => {
  const request = {}

  test('Should request consultations and return the value', async () => {
    vi.mocked(authenticatedGetRequest).mockResolvedValueOnce({
      payload: { value: { consultations: mockConsultations } }
    })

    const result = await fetchConsultations(request)

    expect(authenticatedGetRequest).toHaveBeenCalledWith(
      request,
      apiRoutes.GET_CONSULTATIONS
    )
    expect(result).toEqual(mockConsultations)
  })

  test('Should return an empty array when there is no value', async () => {
    vi.mocked(authenticatedGetRequest).mockResolvedValueOnce({ payload: {} })

    expect(await fetchConsultations(request)).toEqual([])
  })
})

describe('#toConsultationViewModel', () => {
  test('Should work out the received date, closing date and days left', () => {
    const result = toConsultationViewModel(consultation(), NOW)

    expect(result.receivedDate.format('YYYY-MM-DD')).toBe('2026-11-06')
    expect(result.closingDate.format('YYYY-MM-DD')).toBe('2026-11-20')
    expect(result.daysUntilClosing).toBe(0)
  })

  test('Should sort marine plan areas alphabetically without changing the input', () => {
    const areas = ['South West inshore', 'South East inshore', 'south inshore']
    const result = toConsultationViewModel(
      consultation({ marinePlanAreas: areas }),
      NOW
    )

    expect(result.marinePlanAreas).toEqual([
      'South East inshore',
      'south inshore',
      'South West inshore'
    ])
    expect(areas[0]).toBe('South West inshore')
  })

  test('Should leave the closing date empty when there is no duration', () => {
    const result = toConsultationViewModel(
      consultation({ duration: undefined }),
      NOW
    )

    expect(result.closingDate).toBeNull()
    expect(result.daysUntilClosing).toBeNull()
  })

  test('Should default marine plan areas to an empty list', () => {
    expect(
      toConsultationViewModel(consultation({ marinePlanAreas: undefined }), NOW)
        .marinePlanAreas
    ).toEqual([])
  })
})

describe('#formatConsultationsForDisplay', () => {
  test('Should format every column in screenshot order', () => {
    const expectedLink =
      marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_DETAILS.replace(
        '{marineLicenceId}',
        'test-consultation-id'
      )

    expect(
      display({ marinePlanAreas: ['South West inshore', 'South inshore'] })
    ).toEqual([
      {
        html: `<a href="${expectedLink}" class="govuk-link govuk-link--no-visited-state">Test Project</a>`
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

  test('Should always leave Assigned to as a placeholder', () => {
    expect(display().at(-1)).toEqual({ text: '-' })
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

  test('Should return an empty array when there are no consultations', () => {
    expect(formatConsultationsForDisplay([])).toEqual([])
  })
})

describe('#getClosingDateCell', () => {
  const cellFor = (overrides) =>
    getClosingDateCell(toConsultationViewModel(consultation(overrides), NOW))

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

  test('Should show a red countdown for tomorrow', () => {
    const { html } = cellFor({
      consultationStartDate: '2026-11-07T09:00:00.000Z'
    })

    expect(html).toContain('app-contextual-date--red')
    expect(html).toContain('Closes tomorrow')
  })

  test('Should show a plain, non-bold date for an Application notification closing today', () => {
    expect(cellFor({ consultationType: 'APPLICATION_NOTIFICATION' })).toEqual({
      text: '20 Nov 2026'
    })
  })

  test('Should show a placeholder when there is no closing date', () => {
    expect(cellFor({ duration: null })).toEqual({ text: '-' })
  })
})

describe('#buildTableHeadings', () => {
  test('Should mark the active column and link it to the reverse order', () => {
    const headings = buildTableHeadings({ sort: 'closingDate', order: 'asc' })

    expect(headings.map(({ text }) => text)).toEqual([
      'Application name',
      'Reference',
      'Marine plan area',
      'Type',
      'Status',
      'Closing date',
      'Received',
      'Assigned to'
    ])
    expect(headings[5]).toEqual({
      text: 'Closing date',
      href: '/consultations?sort=closingDate&order=desc',
      ariaSort: 'ascending'
    })
  })

  test('Should link the active column back to ascending when it is descending', () => {
    const headings = buildTableHeadings({ sort: 'reference', order: 'desc' })

    expect(headings[1]).toEqual({
      text: 'Reference',
      href: '/consultations?sort=reference&order=asc',
      ariaSort: 'descending'
    })
  })

  test('Should link inactive columns to ascending with aria-sort none', () => {
    const headings = buildTableHeadings({ sort: 'closingDate', order: 'desc' })

    expect(headings[0]).toEqual({
      text: 'Application name',
      href: '/consultations?sort=applicationName&order=asc',
      ariaSort: 'none'
    })
  })

  test('Should not make Assigned to sortable', () => {
    expect(
      buildTableHeadings({ sort: 'closingDate', order: 'asc' }).at(-1)
    ).toEqual({ text: 'Assigned to' })
  })
})

describe('#getConsultationStatusCell', () => {
  test('Should render Response needed as a blue tag', () => {
    expect(getConsultationStatusCell('RESPONSE_NEEDED')).toEqual({
      html: '<strong class="govuk-tag govuk-tag--blue">Response needed</strong>'
    })
  })

  test('Should render For information as a grey tag', () => {
    expect(getConsultationStatusCell('NO_RESPONSE_NEEDED')).toEqual({
      html: '<strong class="govuk-tag govuk-tag--grey">For information</strong>'
    })
  })

  test('Should render Responded as a green tag', () => {
    expect(getConsultationStatusCell('RESPONDED')).toEqual({
      html: '<strong class="govuk-tag govuk-tag--green">Responded</strong>'
    })
  })

  test('Should render a placeholder for an unknown status', () => {
    expect(getConsultationStatusCell('UNKNOWN')).toEqual({ text: '-' })
  })
})

import {
  buildConsultationDetailsViewModel,
  getPageHeading
} from './view-model.js'

const NOW = new Date('2026-11-20T10:00:00.000Z')

const requestForAdvice = {
  id: 'consultation-1',
  projectName: 'Dart estuary navigation buoy replacement',
  applicationReference: 'MLA/2026/10029',
  marinePlanAreas: ['South West Inshore', 'South Inshore'],
  consultationType: 'REQUEST_FOR_ADVICE',
  consultationStatus: 'RESPONSE_NEEDED',
  consultationStartDate: '2026-11-07T09:00:00.000Z',
  daysToRespondForConsultees: 14,
  assignedTo: 'user-1',
  notes: 'Advise on seagrass',
  whoMarineLicenceIsFor: 'Dart Estuary Moorings Ltd',
  projectBackground: 'Replace 6 buoys'
}

const applicationNotification = {
  ...requestForAdvice,
  consultationType: 'APPLICATION_NOTIFICATION',
  consultationStatus: 'NO_RESPONSE_NEEDED'
}

const users = { 'user-1': 'Jordan Lee' }

const build = (overrides = {}, type = requestForAdvice) =>
  buildConsultationDetailsViewModel({ ...type, ...overrides }, users, NOW)

describe('getPageHeading', () => {
  test.each([
    ['REQUEST_FOR_ADVICE', 'Request for advice'],
    ['APPLICATION_NOTIFICATION', 'Application notification']
  ])('returns the heading for %s', (type, heading) => {
    expect(getPageHeading(type)).toBe(heading)
  })
})

describe('buildConsultationDetailsViewModel', () => {
  test('builds the request for advice page', () => {
    expect(build()).toEqual({
      heading: 'Request for advice',
      aboutHeading: 'About this request',
      respondButtonText: 'Respond to this request',
      caption: 'MLA/2026/10029 – Dart estuary navigation buoy replacement',
      status: {
        html: '<strong class="govuk-tag govuk-tag--blue">Response needed</strong>'
      },
      closingDate: {
        html: '<div class="app-contextual-date app-contextual-date--red"><strong class="app-contextual-date__date">21 November 2026</strong><span class="app-contextual-date__label">Closes tomorrow</span></div>'
      },
      closingDateText: '21 November 2026',
      receivedDate: '7 November 2026',
      assignedTo: 'Jordan Lee',
      whoMarineLicenceIsFor: 'Dart Estuary Moorings Ltd',
      projectName: 'Dart estuary navigation buoy replacement',
      marinePlanAreaLabel: 'Marine plan areas',
      marinePlanAreas: { html: 'South Inshore<br>South West Inshore' },
      projectBackground: { html: 'Replace 6 buoys' },
      notes: 'Advise on seagrass'
    })
  })

  test('builds the application notification page without a countdown', () => {
    expect(build({}, applicationNotification)).toMatchObject({
      heading: 'Application notification',
      aboutHeading: 'About this notification',
      respondButtonText: 'Respond to this application',
      status: {
        html: '<strong class="govuk-tag govuk-tag--grey">For information</strong>'
      },
      closingDate: { text: '21 November 2026' },
      closingDateText: '21 November 2026'
    })
  })

  test('shows the closing date without a countdown when it is more than a week away', () => {
    expect(build({ daysToRespondForConsultees: 28 }).closingDate).toEqual({
      text: '5 December 2026'
    })
  })

  test('uses the singular label for one marine plan area', () => {
    expect(build({ marinePlanAreas: ['South Inshore'] })).toMatchObject({
      marinePlanAreaLabel: 'Marine plan area',
      marinePlanAreas: { html: 'South Inshore' }
    })
  })

  test('shows "-" for missing values', () => {
    expect(
      build({
        assignedTo: undefined,
        whoMarineLicenceIsFor: null,
        projectBackground: undefined,
        marinePlanAreas: [],
        consultationStartDate: undefined
      })
    ).toMatchObject({
      assignedTo: '-',
      whoMarineLicenceIsFor: '-',
      projectBackground: { text: '-' },
      marinePlanAreas: { text: '-' },
      closingDate: { text: '-' },
      closingDateText: '-',
      receivedDate: '-'
    })
  })

  test('highlights the redaction label and escapes the rest of the summary', () => {
    expect(
      build({ projectBackground: 'Works at <b>***REDACTED***</b>' })
        .projectBackground
    ).toEqual({
      html: 'Works at &lt;b&gt;<span class="app-redaction-label">***REDACTED***</span>&lt;/b&gt;'
    })
  })

  test('leaves a missing reference out of the caption', () => {
    expect(build({ applicationReference: undefined }).caption).toBe(
      'Dart estuary navigation buoy replacement'
    )
  })
})

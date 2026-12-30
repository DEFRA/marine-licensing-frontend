import { buildConsultationDetailsViewModel } from './utils.js'

const NOW = new Date('2026-11-20T10:00:00.000Z')

const requestForAdvice = {
  id: 'consultation-1',
  projectName: 'Dart estuary navigation buoy replacement',
  applicationReference: 'MLA/2026/10029',
  marinePlanAreas: ['South West Inshore', 'South Inshore'],
  consultationType: 'REQUEST_FOR_ADVICE',
  consultationStatus: 'RESPONSE_NEEDED',
  consultationStartDate: '2026-11-07T09:00:00.000Z',
  closingDate: '2026-11-21T00:00:00.000Z',
  assignedTo: 'user-1',
  notes: 'Advise on seagrass',
  whoMarineLicenceIsFor: 'Dart Estuary Moorings Ltd',
  projectBackground: 'Replace buoys at ***REDACTED***'
}

const applicationNotification = {
  ...requestForAdvice,
  consultationType: 'APPLICATION_NOTIFICATION',
  consultationStatus: 'NO_RESPONSE_NEEDED'
}

const users = { 'user-1': 'Jordan Lee' }

const build = (overrides = {}, type = requestForAdvice) =>
  buildConsultationDetailsViewModel({ ...type, ...overrides }, users, NOW)

describe('buildConsultationDetailsViewModel', () => {
  test('builds the request for advice page', () => {
    expect(build()).toEqual({
      heading: 'Request for advice',
      aboutHeading: 'About this request',
      respondButtonText: 'Respond to this request',
      pageCaption: 'MLA/2026/10029 – Dart estuary navigation buoy replacement',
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
      projectBackground: 'Replace buoys at ***REDACTED***',
      notes: 'Advise on seagrass',
      isClosed: false,
      hasResponded: false,
      responseSent: null
    })
  })

  test('builds a closed page without the countdown', () => {
    expect(build({ isClosed: true })).toMatchObject({
      isClosed: true,
      closingDate: { text: '21 November 2026' }
    })
  })

  test('shows who sent the response, when, and what it said', () => {
    expect(
      build({
        isClosed: true,
        consultationStatus: 'RESPONDED',
        response: 'No objection',
        respondedBy: { contactId: 'user-1', name: 'Jordan Lee' },
        respondedAt: '2026-11-04T23:30:00.000Z'
      })
    ).toMatchObject({
      status: {
        html: '<strong class="govuk-tag govuk-tag--green">Responded</strong>'
      },
      hasResponded: true,
      responseSent: {
        sentBy: 'Sent by Jordan Lee on 4 November 2026',
        text: 'No objection'
      }
    })
  })

  test('shows a dash for a response with no sender', () => {
    expect(
      build({
        consultationStatus: 'RESPONDED',
        response: 'No objection',
        respondedAt: '2026-11-04T23:30:00.000Z'
      }).responseSent.sentBy
    ).toBe('Sent by - on 4 November 2026')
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
        consultationStartDate: undefined,
        closingDate: undefined
      })
    ).toMatchObject({
      assignedTo: '-',
      whoMarineLicenceIsFor: '-',
      projectBackground: '-',
      closingDateText: null,
      receivedDate: '-'
    })
  })

  test('leaves a missing reference out of the caption', () => {
    expect(build({ applicationReference: undefined }).pageCaption).toBe(
      'Dart estuary navigation buoy replacement'
    )
  })
})

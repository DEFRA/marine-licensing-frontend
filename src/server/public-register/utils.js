import Wreck from '@hapi/wreck'
import { getTraceId } from '@defra/hapi-tracing'
import { config } from '#src/config/config.js'
import { marineLicenceRoutes } from '#src/server/common/constants/routes.js'
import { toApplicationReferenceUrlSegment } from '#src/server/common/helpers/marine-licence/application-reference-url-segment.js'
import { wrapRedactionLabels } from '#src/server/common/helpers/marine-licence/redaction-label.js'
import {
  CLOSING_SOON_DAYS,
  getClosingDate,
  getDaysUntilClosing
} from '#src/server/marine-licence/consultations/closing-date.js'

export const MARINE_LICENCES_ENDPOINT = '/marine-licences'

/**
 * @param {string} path
 * @returns {Promise<{ payload: unknown }>}
 */
export const fetchFromPublicRegister = async (path) => {
  const headers = {
    'Content-Type': 'application/json'
  }

  const tracingHeader = config.get('tracing.header')
  const traceId = getTraceId()

  if (traceId) {
    headers[tracingHeader] = traceId
  }

  const { apiUrl, timeout } = config.get('publicRegister')
  return Wreck.get(`${apiUrl}${path}`, {
    headers,
    json: true,
    timeout
  })
}

export const getFromPublicRegister = async (applicationReference) => {
  const { payload } = await fetchFromPublicRegister(
    `${MARINE_LICENCES_ENDPOINT}/${applicationReference}`
  )
  return payload
}

export const isConsultationOpen = (closingDate, now = new Date()) => {
  const date = getClosingDate(closingDate)
  return Boolean(date) && getDaysUntilClosing(date, now) >= 0
}

const getRelativeDay = (days) => {
  if (days === 0) {
    return ' (today)'
  }
  if (days === 1) {
    return ' (tomorrow)'
  }
  if (days > 1 && days <= CLOSING_SOON_DAYS) {
    return ` (in ${days} days)`
  }
  return ''
}

export const formatClosingDate = (closingDate, now) => {
  const date = getClosingDate(closingDate)

  if (!date) {
    return ''
  }

  return `${date.format('D MMMM YYYY')}${getRelativeDay(getDaysUntilClosing(date, now))}`
}

const textRow = (key, text) =>
  text ? { key: { text: key }, value: { text } } : null

const linesRow = (key, lines) =>
  lines?.length
    ? {
        key: { text: key },
        value: {
          html: lines.map((line) => wrapRedactionLabels(line)).join('<br>')
        }
      }
    : null

/**
 * @param {Array<Record<string, any>>} entries
 * @param {Date} [now]
 */
export const toRegisterEntries = (entries, now = new Date()) =>
  entries
    .filter((entry) => entry.recordReference)
    .map((entry) => ({
      text: entry.projectName || entry.recordReference,
      href: `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS_PUBLIC}/${toApplicationReferenceUrlSegment(entry.recordReference)}`,
      rows: [
        textRow('Application reference', entry.recordReference),
        textRow('Marine plan area', entry.marinePlanAreas?.join(', ')),
        linesRow('Activity', entry.activities),
        textRow(
          'Consultation closes',
          formatClosingDate(entry.closingDate, now)
        )
      ].filter(Boolean)
    }))

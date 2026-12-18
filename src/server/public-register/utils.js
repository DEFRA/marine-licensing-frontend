import { marineLicenceRoutes } from '#src/server/common/constants/routes.js'
import { toApplicationReferenceUrlSegment } from '#src/server/common/helpers/marine-licence/application-reference-url-segment.js'
import { wrapRedactionLabels } from '#src/server/common/helpers/marine-licence/redaction-label.js'
import {
  CLOSING_SOON_DAYS,
  getDaysUntilClosing,
  getLondonDate
} from '#src/server/marine-licence/consultations/closing-date.js'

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

const formatClosingDate = (closingDate, now) => {
  const londonDate = getLondonDate(closingDate)

  if (!londonDate) {
    return ''
  }

  return `${londonDate.format('D MMMM YYYY')}${getRelativeDay(getDaysUntilClosing(londonDate, now))}`
}

const textRow = (key, text) =>
  text ? { key: { text: key }, value: { text } } : null

const linesRow = (key, lines = []) =>
  lines.length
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
  entries.map((entry) => ({
    text: entry.projectName || entry.applicationReference,
    href: `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS_PUBLIC}/${toApplicationReferenceUrlSegment(entry.applicationReference)}`,
    rows: [
      textRow('Application reference', entry.applicationReference),
      textRow('Marine plan area', entry.marinePlanAreas?.join(', ')),
      linesRow('Activity', entry.activities),
      textRow('Consultation closes', formatClosingDate(entry.closingDate, now))
    ].filter(Boolean)
  }))

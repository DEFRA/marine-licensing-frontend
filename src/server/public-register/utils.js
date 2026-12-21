import { marineLicenceRoutes } from '#src/server/common/constants/routes.js'
import { toApplicationReferenceUrlSegment } from '#src/server/common/helpers/marine-licence/application-reference-url-segment.js'
import { wrapRedactionLabels } from '#src/server/common/helpers/marine-licence/redaction-label.js'
import {
  CLOSING_SOON_DAYS,
  getClosingDate,
  getDaysUntilClosing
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

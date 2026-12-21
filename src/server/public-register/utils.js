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

export const formatEntriesForDisplay = (entries) =>
  entries.map((entry) => {
    const projectName = asDisplayString(entry.projectName) || '-'
    const status = asDisplayString(entry.status) || 'Active'
    const applicationType = asDisplayString(entry.applicationType)
    const applicationId = asDisplayString(entry.applicationId)
    const applicationReference =
      asDisplayString(entry.applicationReference) || '-'
    const dateSubmitted = asDisplayString(entry.dateSubmitted)
    const viewUrl = getPublicViewDetailsUrl(
      applicationType,
      applicationId,
      asDisplayString(entry.applicationReference)
    )

    return [
      { text: applicationReference },
      { text: projectName },
      { text: getApplicationTypeLabel(applicationType) },
      { text: formatMarinePlanArea(entry) },
      {
        text: dateSubmitted ? formatDate(dateSubmitted, 'd MMM yyyy') : '-'
      },
      {
        html: `<strong class="govuk-tag ${getTagStyle(status)}">${escapeHtml(status)}</strong>`
      },
      {
        html: `<a class="govuk-link govuk-link--no-visited-state" href="${viewUrl}">View details<span class="govuk-visually-hidden"> of ${escapeHtml(projectName)}</span></a>`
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

import { londonToday } from '#src/server/common/helpers/dates/london-today.js'
import {
  CONSULTATION_STATUS_CODE,
  CONSULTATION_TYPE_CODE
} from '#src/server/common/constants/marine-licence.js'

export const CLOSING_SOON_DAYS = 7
export const CLOSING_URGENT_DAYS = 2

export const COUNTDOWN_COLOUR = {
  ORANGE: 'orange',
  RED: 'red'
}

const OPEN_STATUSES = new Set([
  CONSULTATION_STATUS_CODE.RESPONSE_NEEDED,
  CONSULTATION_STATUS_CODE.NO_RESPONSE_NEEDED
])

export const getLondonDate = (isoDateTime) => {
  if (!isoDateTime) {
    return null
  }
  const date = new Date(isoDateTime)
  return Number.isNaN(date.getTime()) ? null : londonToday(date)
}

export const getClosingDate = (
  consultationStartDate,
  daysToRespondForConsultees
) => {
  const receivedDate = getLondonDate(consultationStartDate)

  if (
    !receivedDate ||
    !Number.isInteger(daysToRespondForConsultees) ||
    daysToRespondForConsultees < 0
  ) {
    return null
  }

  return receivedDate.add(daysToRespondForConsultees, 'day')
}

export const getDaysUntilClosing = (closingDate, now = new Date()) =>
  closingDate ? closingDate.diff(londonToday(now), 'day') : null

const getCountdownText = (days) => {
  if (days === 0) {
    return 'Closes today'
  }
  if (days === 1) {
    return 'Closes tomorrow'
  }
  return `Closes in ${days} days`
}

export const getClosingCountdown = (consultationType, days) => {
  if (
    consultationType !== CONSULTATION_TYPE_CODE.REQUEST_FOR_ADVICE ||
    days === null ||
    days < 0 ||
    days > CLOSING_SOON_DAYS
  ) {
    return null
  }

  return {
    text: getCountdownText(days),
    colour:
      days <= CLOSING_URGENT_DAYS
        ? COUNTDOWN_COLOUR.RED
        : COUNTDOWN_COLOUR.ORANGE
  }
}

export const isOpenConsultation = ({ consultationStatus, daysUntilClosing }) =>
  OPEN_STATUSES.has(consultationStatus) &&
  (daysUntilClosing === null || daysUntilClosing >= 0)

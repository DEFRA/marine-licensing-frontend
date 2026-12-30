import { CONSULTATION_STATUS_CODE } from '#src/server/common/constants/marine-licence.js'

export const hasResponded = (consultation) =>
  consultation.consultationStatus === CONSULTATION_STATUS_CODE.RESPONDED

export const canRespond = (consultation, userSession) =>
  !hasResponded(consultation) &&
  !consultation.isClosed &&
  Boolean(userSession?.contactId) &&
  consultation.assignedTo === userSession.contactId

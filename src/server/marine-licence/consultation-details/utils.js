import {
  getClosingDateCell,
  getConsultationStatusCell,
  getMarinePlanAreaCell,
  LONG_DATE_FORMAT,
  toConsultationViewModel
} from '#src/server/marine-licence/consultations/utils.js'
import { getLondonDate } from '#src/server/marine-licence/consultations/closing-date.js'
import { CONSULTATION_DETAILS_PAGE_TEXT } from '#src/server/marine-licence/consultation-details/constants.js'
import { hasResponded } from '#src/server/common/helpers/marine-licence/consultation/utils.js'

const formatDateOrDash = (date) => date?.format(LONG_DATE_FORMAT) ?? '-'

const getMarinePlanAreaLabel = (marinePlanAreas) =>
  marinePlanAreas.length > 1 ? 'Marine plan areas' : 'Marine plan area'

const getResponseSent = (consultation) => {
  if (!hasResponded(consultation)) {
    return null
  }

  const sentOn = formatDateOrDash(getLondonDate(consultation.respondedAt))

  return {
    sentBy: `Sent by ${consultation.respondedBy?.name ?? '-'} on ${sentOn}`,
    text: consultation.response
  }
}

export const buildConsultationDetailsViewModel = (
  consultation,
  users,
  now = new Date()
) => {
  const viewModel = toConsultationViewModel(consultation, now, users)
  const isClosed = Boolean(consultation.isClosed)

  return {
    ...CONSULTATION_DETAILS_PAGE_TEXT[consultation.consultationType],
    pageCaption: [consultation.applicationReference, consultation.projectName]
      .filter(Boolean)
      .join(' – '),
    status: getConsultationStatusCell(consultation.consultationStatus),
    closingDate: getClosingDateCell(viewModel, {
      dateFormat: LONG_DATE_FORMAT,
      showCountdown: !isClosed
    }),
    closingDateText: viewModel.closingDate?.format(LONG_DATE_FORMAT) ?? null,
    receivedDate: formatDateOrDash(viewModel.receivedDate),
    assignedTo: viewModel.assignee || '-',
    whoMarineLicenceIsFor: consultation.whoMarineLicenceIsFor || '-',
    projectName: consultation.projectName,
    marinePlanAreaLabel: getMarinePlanAreaLabel(viewModel.marinePlanAreas),
    marinePlanAreas: getMarinePlanAreaCell(viewModel),
    projectBackground: consultation.projectBackground || '-',
    notes: consultation.notes,
    isClosed,
    hasResponded: hasResponded(consultation),
    responseSent: getResponseSent(consultation)
  }
}

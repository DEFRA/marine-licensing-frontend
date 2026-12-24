import {
  getClosingDateCell,
  getConsultationStatusCell,
  getMarinePlanAreaCell,
  LONG_DATE_FORMAT,
  toConsultationViewModel
} from '#src/server/marine-licence/consultations/utils.js'
import { CONSULTATION_DETAILS_PAGE_TEXT } from '#src/server/marine-licence/consultation-details/constants.js'

const formatDateOrDash = (date) => date?.format(LONG_DATE_FORMAT) ?? '-'

const getMarinePlanAreaLabel = (marinePlanAreas) =>
  marinePlanAreas.length > 1 ? 'Marine plan areas' : 'Marine plan area'

export const buildConsultationDetailsViewModel = (
  consultation,
  users,
  now = new Date()
) => {
  const viewModel = toConsultationViewModel(consultation, now, users)

  return {
    ...CONSULTATION_DETAILS_PAGE_TEXT[consultation.consultationType],
    pageCaption: [consultation.applicationReference, consultation.projectName]
      .filter(Boolean)
      .join(' – '),
    status: getConsultationStatusCell(consultation.consultationStatus),
    closingDate: getClosingDateCell(viewModel, LONG_DATE_FORMAT),
    closingDateText: viewModel.closingDate?.format(LONG_DATE_FORMAT) ?? null,
    receivedDate: formatDateOrDash(viewModel.receivedDate),
    assignedTo: viewModel.assignee || '-',
    whoMarineLicenceIsFor: consultation.whoMarineLicenceIsFor || '-',
    projectName: consultation.projectName,
    marinePlanAreaLabel: getMarinePlanAreaLabel(viewModel.marinePlanAreas),
    marinePlanAreas: getMarinePlanAreaCell(viewModel),
    projectBackground: consultation.projectBackground || '-',
    notes: consultation.notes
  }
}

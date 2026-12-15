import { CONSULTATION_TYPE_CODE } from '#src/server/common/constants/marine-licence.js'
import { wrapRedactionLabels } from '#src/server/common/helpers/marine-licence/redaction-label.js'
import {
  getClosingDateCell,
  getConsultationStatusCell,
  getMarinePlanAreaCell,
  toConsultationViewModel
} from '#src/server/marine-licence/consultations/utils.js'

const DISPLAY_DATE_FORMAT = 'D MMMM YYYY'
const NO_VALUE = '-'

const PAGE_TEXT = {
  [CONSULTATION_TYPE_CODE.REQUEST_FOR_ADVICE]: {
    heading: 'Request for advice',
    aboutHeading: 'About this request',
    respondButtonText: 'Respond to this request'
  },
  [CONSULTATION_TYPE_CODE.APPLICATION_NOTIFICATION]: {
    heading: 'Application notification',
    aboutHeading: 'About this notification',
    respondButtonText: 'Respond to this application'
  }
}

export const getPageHeading = (consultationType) =>
  PAGE_TEXT[consultationType].heading

const formatDate = (date) => date?.format(DISPLAY_DATE_FORMAT) ?? NO_VALUE

const getMarinePlanAreaLabel = (marinePlanAreas) =>
  marinePlanAreas.length > 1 ? 'Marine plan areas' : 'Marine plan area'

export const buildConsultationDetailsViewModel = (
  consultation,
  users,
  now = new Date()
) => {
  const viewModel = toConsultationViewModel(consultation, now, users)

  return {
    ...PAGE_TEXT[consultation.consultationType],
    caption: [consultation.applicationReference, consultation.projectName]
      .filter(Boolean)
      .join(' – '),
    status: getConsultationStatusCell(consultation.consultationStatus),
    closingDate: getClosingDateCell(viewModel, DISPLAY_DATE_FORMAT),
    closingDateText: formatDate(viewModel.closingDate),
    receivedDate: formatDate(viewModel.receivedDate),
    assignedTo: viewModel.assignee || NO_VALUE,
    whoMarineLicenceIsFor: consultation.whoMarineLicenceIsFor || NO_VALUE,
    projectName: consultation.projectName,
    marinePlanAreaLabel: getMarinePlanAreaLabel(viewModel.marinePlanAreas),
    marinePlanAreas: getMarinePlanAreaCell(viewModel),
    projectBackground: consultation.projectBackground
      ? { html: wrapRedactionLabels(consultation.projectBackground) }
      : { text: NO_VALUE },
    notes: consultation.notes
  }
}

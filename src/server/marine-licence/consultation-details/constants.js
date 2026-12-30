import { CONSULTATION_TYPE_CODE } from '#src/server/common/constants/marine-licence.js'

export const CONSULTATION_DETAILS_PAGE_TEXT = {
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

import { routes } from '#src/server/common/constants/routes.js'
import { isDownloadablePdf } from '#src/server/common/helpers/mcms-context/is-downloadable-pdf.js'
import {
  getHandoffContext,
  isHandoffAttempt,
  saveHandoffContext
} from './handoff-context.js'

const title = 'You need a marine licence'
const pathToPageTemplate = 'defraid-guidance/self-service-marine-licence/index'

export const selfServiceMarineLicenceController = {
  options: { auth: false },
  handler(request, h) {
    if (isHandoffAttempt(request.query) && !saveHandoffContext(request)) {
      return h.redirect(routes.SERVICE_HOME)
    }

    const context = getHandoffContext(request)
    if (!context) {
      return h.redirect(routes.SERVICE_HOME)
    }

    return h.view(pathToPageTemplate, {
      pageTitle: title,
      heading: title,
      answersUrl: context.pdfDownloadUrl,
      isPdf: isDownloadablePdf(context.pdfDownloadUrl)
    })
  }
}

import Boom from '@hapi/boom'
import { marineLicenceRoutes } from '#src/server/common/constants/routes.js'
import { createFailAction } from '#src/server/common/helpers/createFailAction.js'
import { publicRegisterCommentSchema } from '#src/server/common/validation/public-register-comment/schema.js'
import {
  publicRegisterCommentErrorMessages,
  publicRegisterCommentSettings
} from '#src/server/common/validation/public-register-comment/constants.js'
import {
  getFromPublicRegister,
  isConsultationOpen
} from '#src/server/public-register/utils.js'
import { viewMarineLicencePublicParamsSchema } from '#src/server/marine-licence/view-marine-licence-public/schema.js'

export const PUBLIC_REGISTER_COMMENT_VIEW_ROUTE =
  'marine-licence/public-register-comment/index'

const getBackLink = (request) =>
  `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS_PUBLIC}/${request.params.applicationReference}`

export const getFromPublicRegister = async (applicationReference) => {
  const entry = await getFromPublicRegister(applicationReference)

  if (!isConsultationOpen(entry.closingDate)) {
    throw Boom.forbidden('Consultation has closed')
  }

  return entry
}

export const publicRegisterCommentController = {
  options: {
    auth: false,
    validate: {
      params: viewMarineLicencePublicParamsSchema,
      failAction: () => Boom.forbidden()
    }
  },
  async handler(request, h) {
    const entry = await getFromPublicRegister(
      request.params.applicationReference
    )

    return h.view(PUBLIC_REGISTER_COMMENT_VIEW_ROUTE, {
      ...publicRegisterCommentSettings,
      projectName: entry.projectName,
      payload: {},
      backLink: getBackLink(request)
    })
  }
}

export const publicRegisterCommentSubmitController = {
  options: {
    auth: false,
    validate: {
      params: viewMarineLicencePublicParamsSchema,
      payload: publicRegisterCommentSchema,
      failAction: async (request, h, err) => {
        if (err.output?.payload?.validation?.source === 'params') {
          return Boom.forbidden()
        }

        const entry = await getFromPublicRegister(
          request.params.applicationReference
        )

        return createFailAction({
          viewRoute: PUBLIC_REGISTER_COMMENT_VIEW_ROUTE,
          settings: publicRegisterCommentSettings,
          errorMessages: publicRegisterCommentErrorMessages,
          projectName: entry.projectName,
          backLink: getBackLink(request),
          payload: request.payload
        })(request, h, err)
      }
    }
  },
  async handler(request, h) {
    const entry = await getFromPublicRegister(
      request.params.applicationReference
    )

    return h.view(PUBLIC_REGISTER_COMMENT_VIEW_ROUTE, {
      ...publicRegisterCommentSettings,
      projectName: entry.projectName,
      payload: request.payload,
      backLink: getBackLink(request)
    })
  }
}

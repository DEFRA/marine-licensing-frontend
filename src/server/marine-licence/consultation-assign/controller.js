import {
  apiRoutes,
  marineLicenceConsultationDetailsRoutes,
  routes
} from '#src/server/common/constants/routes.js'
import {
  clearStoredReferrer,
  getBackUrl,
  storeReferrer
} from '#src/server/common/helpers/referrer-validation.js'
import { authenticatedPatchRequest } from '#src/server/common/helpers/authenticated-requests.js'
import { validateConsulteeUserSession } from '#src/server/common/helpers/user-session-validators.js'
import {
  fetchConsultations,
  getConsultationsPath
} from '#src/server/marine-licence/consultations/utils.js'
import { CONSULTATION_VIEW } from '#src/server/common/constants/marine-licence.js'
import { consultationAssignSchema } from '#src/server/marine-licence/consultation-assign/schema.js'
import {
  errorDescriptionByFieldName,
  mapErrorsForDisplay
} from '#src/server/common/helpers/errors.js'
import { getUserSession } from '#src/server/common/plugins/auth/utils.js'
import { fetchAssignableUsers } from '#src/server/common/helpers/marine-licence/consultation/assignable-users.js'
import {
  ASSIGN_ACTION,
  CONSULTATION_ASSIGN_SUCCESS_KEY,
  CONSULTATIONS_ERROR_KEY
} from '#src/server/common/constants/cache.js'

export const CONSULTATION_ASSIGN_VIEW_ROUTE =
  'marine-licence/consultation-assign/index'

const ASSIGN_PATH =
  marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_ASSIGN

export const consultationAssignErrorMessages = {
  CONSULTATIONS_REQUIRED: 'Select the consultations you want to assign',
  CONSULTATION_USER_REQUIRED: 'Select who you want to assign to'
}

export const consultationAssignSettings = {
  pageTitle: 'Assign consultation',
  heading: 'Assign consultation'
}

const isClosedView = (request) =>
  request.payload?.consultationView === CONSULTATION_VIEW.CLOSED

const getView = (request) =>
  isClosedView(request) ? CONSULTATION_VIEW.CLOSED : CONSULTATION_VIEW.OPEN

const getSelectedConsultations = async (request, consultationIds) => {
  const { consultations } = await fetchConsultations(
    request,
    {},
    getView(request)
  )

  return consultations.filter(({ id }) => consultationIds.includes(id))
}

const fetchUsersForOrganisation = async (request) => {
  const userSession = await getUserSession(request, request.state?.userSession)

  return fetchAssignableUsers(request, userSession?.organisationId)
}

const toConsultationIds = (payload) => [payload?.consultationIds ?? []].flat()

const storeAssignSuccess = (request, details) =>
  request.yar.flash(CONSULTATION_ASSIGN_SUCCESS_KEY, details, true)

const getAssignedProjectName = async (request, ids) => {
  if (ids.length !== 1) {
    return undefined
  }

  try {
    const [consultation] = await getSelectedConsultations(request, ids)
    return consultation?.projectName
  } catch (error) {
    request.logger.error(
      { err: error },
      'Error fetching the assigned consultation name'
    )
    return undefined
  }
}

const getReturnLink = (request) =>
  isClosedView(request)
    ? routes.CONSULTATIONS_CLOSED
    : getBackUrl(request, routes.CONSULTATIONS, [ASSIGN_PATH])

const getSubmitReturnLink = (request, action) =>
  action === ASSIGN_ACTION.UNASSIGN
    ? getConsultationsPath(getView(request))
    : getReturnLink(request)

const submitAssignment = async (request, h, { user, action }) => {
  const ids = toConsultationIds(request.payload)

  await authenticatedPatchRequest(request, apiRoutes.ASSIGN_CONSULTATION, {
    ids,
    user
  })
  const projectName = await getAssignedProjectName(request, ids)
  storeAssignSuccess(request, { ids, user, action, projectName })

  const returnLink = getSubmitReturnLink(request, action)
  clearStoredReferrer(request)

  return h.redirect(returnLink)
}

const renderAssignPage = async (request, h, errorContext = {}) => {
  const [consultations, assignableUsers] = await Promise.all([
    getSelectedConsultations(request, toConsultationIds(request.payload)),
    fetchUsersForOrganisation(request)
  ])

  if (!consultations.length) {
    return h.redirect(getConsultationsPath(getView(request)))
  }

  if (!isClosedView(request)) {
    storeReferrer(request, request.headers?.referer, [ASSIGN_PATH])
  }

  return h.view(CONSULTATION_ASSIGN_VIEW_ROUTE, {
    ...consultationAssignSettings,
    backLink: getReturnLink(request),
    consultationView: getView(request),
    showRespondNote: !isClosedView(request),
    unassignAction:
      marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_UNASSIGN,
    consultationIds: consultations.map(({ id }) => id),
    hasAssignedConsultations: consultations.some(
      ({ assignedTo }) => assignedTo
    ),
    consultations: consultations.map((consultation) => ({
      projectName: consultation.projectName,
      applicationReference: consultation.applicationReference,
      assignee: assignableUsers[consultation.assignedTo]
    })),
    users: Object.entries(assignableUsers).map(([value, text]) => ({
      value,
      text
    })),
    ...errorContext
  })
}

export const consultationAssignController = {
  options: {
    pre: [validateConsulteeUserSession]
  },
  handler(_request, h) {
    return h.redirect(routes.CONSULTATIONS)
  }
}

export const consultationAssignSubmitController = {
  options: {
    pre: [validateConsulteeUserSession],
    validate: {
      payload: consultationAssignSchema,
      failAction: async (request, h, err) => {
        const errorSummary = mapErrorsForDisplay(
          err.details,
          consultationAssignErrorMessages
        )
        const errors = errorDescriptionByFieldName(errorSummary)

        if (errors.consultationIds) {
          request.yar.flash(CONSULTATIONS_ERROR_KEY, errorSummary, true)
          return h.redirect(getConsultationsPath(getView(request))).takeover()
        }

        const response = await renderAssignPage(request, h, {
          payload: request.payload,
          errors,
          errorSummary
        })

        return response.takeover()
      }
    }
  },
  async handler(request, h) {
    if (request.payload?.user !== undefined) {
      return submitAssignment(request, h, {
        user: request.payload.user,
        action: ASSIGN_ACTION.ASSIGN
      })
    }

    return renderAssignPage(request, h)
  }
}

export const consultationUnassignSubmitController = {
  options: consultationAssignSubmitController.options,
  handler(request, h) {
    return submitAssignment(request, h, {
      user: null,
      action: ASSIGN_ACTION.UNASSIGN
    })
  }
}

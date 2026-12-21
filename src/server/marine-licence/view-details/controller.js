import Boom from '@hapi/boom'
import { errorMessages } from '#src/server/common/constants/error-messages.js'
import {
  routes,
  marineLicenceRoutes
} from '#src/server/common/constants/routes.js'
import { getMarineLicenceService } from '#src/services/marine-licence-service/index.js'
import { isProjectViewable } from '#src/server/common/helpers/view-details/utils.js'
import { buildSummaryData } from '#src/server/common/helpers/marine-licence/summary-data.js'
import { buildSiteData } from '#src/server/common/helpers/marine-licence/site-data.js'
import { waterFrameworkReviewData } from '#src/server/common/helpers/marine-licence/water-framework-directive/water-framework-review-data.js'
import { buildMarinePlanPoliciesData } from '#src/server/common/helpers/marine-licence/marine-plan-policies-data.js'
import { buildMarinePlanPolicyDocumentsData } from '#src/server/common/helpers/marine-licence/marine-plan-policy-documents-data.js'
import { buildPublicRegisterRows } from '#src/server/common/helpers/marine-licence/public-register-rows.js'
import { PROJECT_STATUS } from '#src/server/common/constants/projects.js'
import { buildApplicationDetailsCardData } from '#src/server/marine-licence/view-details/utils.js'
import {
  FEE_ESTIMATE_AMOUNT,
  FEE_ESTIMATE_MONITORING_AMOUNT
} from '#src/server/common/validation/fee-estimate/constants.js'
import { buildApplicationTasks } from '#src/server/common/helpers/marine-licence/application-tasks/build.js'
import { getUserSession } from '#src/server/common/plugins/auth/utils.js'
import { isConsulteeUser } from '#src/server/common/helpers/user-session-utils.js'
import {
  formatClosingDate,
  isConsultationOpen
} from '#src/server/public-register/utils.js'

export const VIEW_DETAILS_VIEW_ROUTE = 'marine-licence/view-details/index'

const getCurrentContactId = async (request) => {
  const userSession = await getUserSession(request, request.state?.userSession)
  return userSession?.contactId
}

const getApplicantBackLink = (status, marineLicenceId) => {
  if (status === PROJECT_STATUS.TRANSFERRED) {
    return `${marineLicenceRoutes.MARINE_LICENCE_APPLICATION_TRANSFERRED}/${marineLicenceId}`
  }

  if (status === PROJECT_STATUS.REJECTED) {
    return `${marineLicenceRoutes.MARINE_LICENCE_APPLICATION_REJECTED}/${marineLicenceId}`
  }

  return routes.DASHBOARD
}

const getServiceMethod = ({ isPublicView, isConsulteeView }) => {
  if (isPublicView) {
    return 'getPublicMarineLicenceByReference'
  }

  if (isConsulteeView) {
    return 'getConsultationMarineLicenceById'
  }

  return 'getMarineLicenceById'
}

const fetchViewableMarineLicence = async (
  request,
  lookupKey,
  serviceMethod
) => {
  const service = getMarineLicenceService(request)
  const marineLicence = await service[serviceMethod](lookupKey)

  if (!isProjectViewable(marineLicence)) {
    request.logger.error(
      {
        tenant: {
          message: `id: ${lookupKey}, status: ${marineLicence.status}, hasApplicationReference: ${!!marineLicence.applicationReference}`
        }
      },
      errorMessages.MARINE_LICENCE_NOT_SUBMITTED
    )
    throw Boom.forbidden(errorMessages.MARINE_LICENCE_NOT_SUBMITTED)
  }

  return marineLicence
}

export const getCommentPanel = ({ closingDate }, applicationReference) => {
  if (!isConsultationOpen(closingDate)) {
    return null
  }

  return {
    closingDate: formatClosingDate(closingDate),
    commentLink:
      marineLicenceRoutes.MARINE_LICENCE_PUBLIC_REGISTER_COMMENT.replace(
        '{applicationReference}',
        applicationReference
      )
  }
}

const buildViewModel = async ({
  request,
  marineLicence,
  marineLicenceId,
  applicationReference,
  isApplicantView,
  isPublicView
}) => {
  const formattedMarineLicence = buildSummaryData(marineLicence)
  const { coordinatesType, summaryData } = buildSiteData(marineLicence)

  const applicationTasks = buildApplicationTasks({
    marineLicence,
    currentContactId: isApplicantView
      ? await getCurrentContactId(request)
      : null
  })

  return {
    pageTitle: formattedMarineLicence.projectName,
    specialLegalPowers: formattedMarineLicence.specialLegalPowers,
    publicRegisterRows: buildPublicRegisterRows(marineLicence.publicRegister),
    harbourAuthority: formattedMarineLicence.harbourAuthority,
    otherAuthorities: formattedMarineLicence.otherAuthorities,
    preferredDates: formattedMarineLicence.preferredDates,
    projectName: formattedMarineLicence.projectName,
    projectBackground: formattedMarineLicence.projectBackground,
    publicConsultation: formattedMarineLicence.publicConsultation,
    coordinatesType,
    summaryData,
    isReadOnly: true,
    pageCaption: marineLicence.applicationReference,
    backLink: isApplicantView
      ? getApplicantBackLink(marineLicence.status, marineLicenceId)
      : null,
    isApplicantView,
    marineLicenceId,
    waterFrameworkDirectiveData: waterFrameworkReviewData(
      formattedMarineLicence.waterFrameworkDirective
    ),
    invoicingData: formattedMarineLicence.invoicing,
    invoicingChangeLink:
      marineLicenceRoutes.MARINE_LICENCE_CHECK_INVOICING_DETAILS,
    marinePlanPolicySections: buildMarinePlanPoliciesData(
      marineLicence,
      isApplicantView
    ),
    marinePlanPolicyDocuments: isApplicantView
      ? buildMarinePlanPolicyDocumentsData(marineLicence)
      : [],
    applicationTasks,
    amount: FEE_ESTIMATE_AMOUNT,
    monitoringAmount: FEE_ESTIMATE_MONITORING_AMOUNT,
    commentPanel: isPublicView
      ? getCommentPanel(marineLicence, applicationReference)
      : null,
    ...buildApplicationDetailsCardData(marineLicence)
  }
}

export const viewDetailsController = {
  async handler(request, h) {
    const { marineLicenceId, applicationReference } = request.params

    const isPublicView = request.path.startsWith(
      marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS_PUBLIC
    )

    const isConsulteeView = isConsulteeUser(request)

    const isApplicantView = !isPublicView && !isConsulteeView

    try {
      const marineLicence = await fetchViewableMarineLicence(
        request,
        isPublicView ? applicationReference : marineLicenceId,
        getServiceMethod({ isPublicView, isConsulteeView })
      )

      const viewModel = await buildViewModel({
        request,
        marineLicence,
        marineLicenceId,
        applicationReference,
        isApplicantView,
        isPublicView
      })

      return h.view(VIEW_DETAILS_VIEW_ROUTE, viewModel)
    } catch (error) {
      if (error.isBoom) {
        throw error
      }

      request.logger.error(error, 'Error displaying marine licence details')
      throw Boom.internal('Error displaying marine licence details')
    }
  }
}

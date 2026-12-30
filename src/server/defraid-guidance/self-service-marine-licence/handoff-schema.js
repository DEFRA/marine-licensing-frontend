import Joi from 'joi'
import {
  requiredQueryParams,
  activityTypes
} from '#src/server/common/constants/mcms-context.js'
import { validatePdfDownloadUrl } from '#src/server/common/helpers/mcms-context/pdf-download-url.js'

const { ACTIVITY_TYPE, pdfDownloadUrl } = requiredQueryParams

export const handoffSchema = Joi.object({
  FAST_TRACK: Joi.string().valid('true').required(),
  [ACTIVITY_TYPE]: Joi.string()
    .valid(...Object.keys(activityTypes))
    .required(),
  [pdfDownloadUrl]: Joi.string()
    .custom(validatePdfDownloadUrl, 'pdfDownloadUrl validation')
    .required()
}).unknown(true)

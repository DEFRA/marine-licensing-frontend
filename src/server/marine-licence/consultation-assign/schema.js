import joi from 'joi'
import { CONSULTATION_VIEW } from '#src/server/common/constants/marine-licence.js'

export const consultationAssignSchema = joi.object({
  consultationIds: joi
    .array()
    .items(joi.string())
    .single()
    .required()
    .messages({ 'any.required': 'CONSULTATIONS_REQUIRED' }),
  consultationView: joi
    .string()
    .valid(...Object.values(CONSULTATION_VIEW))
    .default(CONSULTATION_VIEW.OPEN)
    .failover(CONSULTATION_VIEW.OPEN),
  user: joi.string().guid().messages({
    'string.empty': 'CONSULTATION_USER_REQUIRED',
    'string.guid': 'CONSULTATION_USER_REQUIRED'
  })
})

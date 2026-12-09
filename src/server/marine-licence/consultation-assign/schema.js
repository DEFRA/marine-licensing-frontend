import joi from 'joi'

export const consultationAssignSchema = joi.object({
  consultationIds: joi.array().items(joi.string()).single().required(),
  user: joi.string().guid().messages({
    'string.empty': 'CONSULTATION_USER_REQUIRED',
    'string.guid': 'CONSULTATION_USER_REQUIRED'
  })
})

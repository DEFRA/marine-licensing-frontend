import joi from 'joi'

export const publicRegisterCommentSchema = joi.object({
  comment: joi.string().trim().max(1000).required().messages({
    'string.empty': 'PUBLIC_REGISTER_COMMENT_REQUIRED',
    'any.required': 'PUBLIC_REGISTER_COMMENT_REQUIRED',
    'string.max': 'PUBLIC_REGISTER_COMMENT_MAX_LENGTH'
  })
})

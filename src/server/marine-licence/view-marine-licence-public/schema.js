import joi from 'joi'

const APPLICATION_REFERENCE_URL_SEGMENT = /^MLA-\d{4}-\d{5}$/

export const viewMarineLicencePublicParamsSchema = joi.object({
  applicationReference: joi
    .string()
    .pattern(APPLICATION_REFERENCE_URL_SEGMENT)
    .required()
})

import joi from 'joi'
import {
  CONSULTATION_FILTER_SHOW,
  CONSULTATION_TYPE_CODE,
  MARINE_PLAN_AREAS
} from '#src/server/common/constants/marine-licence.js'

const SORT_VALUE_MAX_LENGTH = 50

export const consultationsFilterSchema = joi.object({
  show: joi.string().valid(...Object.values(CONSULTATION_FILTER_SHOW)),
  assignee: joi.when('show', {
    is: CONSULTATION_FILTER_SHOW.ASSIGNED_TO_SOMEONE_ELSE,
    then: joi.array().items(joi.string().uuid()).single(),
    otherwise: joi.any().strip()
  }),
  type: joi
    .array()
    .items(joi.string().valid(...Object.values(CONSULTATION_TYPE_CODE)))
    .single(),
  closingSoon: joi.boolean(),
  area: joi
    .array()
    .items(joi.string().valid(...MARINE_PLAN_AREAS))
    .single(),
  sort: joi.string().max(SORT_VALUE_MAX_LENGTH),
  order: joi.string().max(SORT_VALUE_MAX_LENGTH)
})

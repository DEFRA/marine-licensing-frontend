import { activityDescriptionSchema } from '#src/server/marine-licence/site-details/activity-description/schema.js'
import {
  ACTIVITY_DESCRIPTION_MAX_LENGTH,
  activityDescriptionErrorMessages
} from '#src/server/marine-licence/site-details/activity-description/constants.js'

describe('#activityDescriptionSchema', () => {
  test('passes with valid input', () => {
    const { error } = activityDescriptionSchema.validate({
      activityDescription: 'A valid activity description'
    })

    expect(error).toBeUndefined()
  })

  test('fails with empty string', () => {
    const { error } = activityDescriptionSchema.validate({
      activityDescription: ''
    })

    expect(error.message).toBe('ACTIVITY_DESCRIPTION_REQUIRED')
  })

  test('fails when field is missing', () => {
    const { error } = activityDescriptionSchema.validate({})

    expect(error.message).toBe('ACTIVITY_DESCRIPTION_REQUIRED')
  })

  test('fails when input exceeds max length', () => {
    const { error } = activityDescriptionSchema.validate({
      activityDescription: 'a'.repeat(ACTIVITY_DESCRIPTION_MAX_LENGTH + 1)
    })

    expect(error.message).toBe('ACTIVITY_DESCRIPTION_MAX_LENGTH')
  })

  test('passes when input is exactly max length', () => {
    const { error } = activityDescriptionSchema.validate({
      activityDescription: 'a'.repeat(ACTIVITY_DESCRIPTION_MAX_LENGTH)
    })

    expect(error).toBeUndefined()
  })

  test('accepts 2,000 characters', () => {
    const { error } = activityDescriptionSchema.validate({
      activityDescription: 'a'.repeat(2000)
    })

    expect(error).toBeUndefined()
  })

  test('rejects 2,001 characters', () => {
    const { error } = activityDescriptionSchema.validate({
      activityDescription: 'a'.repeat(2001)
    })

    expect(error.message).toBe('ACTIVITY_DESCRIPTION_MAX_LENGTH')
  })

  test('max length error message formats the limit with a thousands separator', () => {
    expect(
      activityDescriptionErrorMessages.ACTIVITY_DESCRIPTION_MAX_LENGTH
    ).toBe('Activity description must be 2,000 characters or less')
  })
})

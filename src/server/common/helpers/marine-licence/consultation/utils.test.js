import {
  canRespond,
  hasResponded
} from '#src/server/common/helpers/marine-licence/consultation/utils.js'
import { CONSULTATION_STATUS_CODE } from '#src/server/common/constants/marine-licence.js'

describe('#hasResponded', () => {
  test('Should return true when the consultation status is RESPONDED', () => {
    expect(
      hasResponded({ consultationStatus: CONSULTATION_STATUS_CODE.RESPONDED })
    ).toBe(true)
  })

  test('Should return false when the consultation status is not RESPONDED', () => {
    expect(
      hasResponded({
        consultationStatus: CONSULTATION_STATUS_CODE.RESPONSE_NEEDED
      })
    ).toBe(false)
  })
})

describe('#canRespond', () => {
  const consultation = {
    consultationStatus: CONSULTATION_STATUS_CODE.RESPONSE_NEEDED,
    assignedTo: 'contact-1'
  }

  test('Should return true when assigned to the user and not responded', () => {
    expect(canRespond(consultation, { contactId: 'contact-1' })).toBe(true)
  })

  test('Should return false when assigned to someone else', () => {
    expect(canRespond(consultation, { contactId: 'contact-2' })).toBe(false)
  })

  test('Should return false when the consultation is unassigned and the user has no contact id', () => {
    expect(canRespond({ ...consultation, assignedTo: undefined }, {})).toBe(
      false
    )
  })

  test('Should return false when the consultation is closed', () => {
    expect(
      canRespond(
        { ...consultation, isClosed: true },
        { contactId: 'contact-1' }
      )
    ).toBe(false)
  })

  test('Should return false when already responded', () => {
    expect(
      canRespond(
        {
          ...consultation,
          consultationStatus: CONSULTATION_STATUS_CODE.RESPONDED
        },
        { contactId: 'contact-1' }
      )
    ).toBe(false)
  })
})

import {
  getClosingCountdown,
  getClosingDate,
  getDaysUntilClosing,
  getLondonDate,
  isOpenConsultation
} from './closing-date.js'

const ymd = (date) => date.format('YYYY-MM-DD')

describe('#getLondonDate', () => {
  test('uses the London calendar day for a late-evening start during BST', () => {
    expect(ymd(getLondonDate('2026-07-14T23:30:00.000Z'))).toBe('2026-07-15')
  })

  test('uses the same calendar day for a late-evening start in GMT', () => {
    expect(ymd(getLondonDate('2026-12-14T23:30:00.000Z'))).toBe('2026-12-14')
  })

  test.each([undefined, null, '', 'not a date'])(
    'returns null for %s',
    (value) => {
      expect(getLondonDate(value)).toBeNull()
    }
  )
})

describe('#getClosingDate', () => {
  test('reads the closing date from the API', () => {
    expect(ymd(getClosingDate('2026-11-15T00:00:00.000Z'))).toBe('2026-11-15')
  })

  test.each([undefined, null])('returns null for %s', (value) => {
    expect(getClosingDate(value)).toBeNull()
  })
})

describe('#getDaysUntilClosing', () => {
  const closingDate = getClosingDate('2026-11-15T00:00:00.000Z')

  test('counts whole calendar days, not 24-hour periods', () => {
    expect(
      getDaysUntilClosing(closingDate, new Date('2026-11-14T23:59:00.000Z'))
    ).toBe(1)
    expect(
      getDaysUntilClosing(closingDate, new Date('2026-11-15T00:01:00.000Z'))
    ).toBe(0)
  })

  test('uses the London day during BST late in the evening', () => {
    const summerClosing = getClosingDate('2026-07-15T00:00:00.000Z')

    expect(
      getDaysUntilClosing(summerClosing, new Date('2026-07-14T23:30:00.000Z'))
    ).toBe(0)
  })

  test('is negative once the closing date has passed', () => {
    expect(
      getDaysUntilClosing(closingDate, new Date('2026-11-16T09:00:00.000Z'))
    ).toBe(-1)
  })

  test('returns null when there is no closing date', () => {
    expect(getDaysUntilClosing(null)).toBeNull()
  })
})

describe('#getClosingCountdown', () => {
  test.each([
    [8, null],
    [7, { text: 'Closes in 7 days', colour: 'orange' }],
    [3, { text: 'Closes in 3 days', colour: 'orange' }],
    [2, { text: 'Closes in 2 days', colour: 'red' }],
    [1, { text: 'Closes tomorrow', colour: 'red' }],
    [0, { text: 'Closes today', colour: 'red' }],
    [-1, null],
    [null, null]
  ])('Request for advice with %s days gives %o', (days, expected) => {
    expect(getClosingCountdown('REQUEST_FOR_ADVICE', days)).toEqual(expected)
  })

  test.each([8, 7, 3, 2, 1, 0])(
    'Application notification with %s days never has a countdown',
    (days) => {
      expect(getClosingCountdown('APPLICATION_NOTIFICATION', days)).toBeNull()
    }
  )
})

describe('#isOpenConsultation', () => {
  test.each([
    ['RESPONSE_NEEDED', 0, true],
    ['RESPONSE_NEEDED', 10, true],
    ['NO_RESPONSE_NEEDED', 0, true],
    ['RESPONSE_NEEDED', null, true],
    ['RESPONSE_NEEDED', -1, false],
    ['NO_RESPONSE_NEEDED', -1, false],
    ['RESPONDED', 5, false],
    ['UNKNOWN', 5, false],
    [undefined, 5, false]
  ])('status %s with %s days left is open: %s', (status, days, expected) => {
    expect(
      isOpenConsultation({
        consultationStatus: status,
        daysUntilClosing: days
      })
    ).toBe(expected)
  })
})

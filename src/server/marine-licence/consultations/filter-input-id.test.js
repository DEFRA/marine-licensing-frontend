import { getFilterInputId } from './filter-input-id.js'

describe('#getFilterInputId', () => {
  test.each([
    ['area', 'South West Inshore', 'filter-area-south-west-inshore'],
    ['type', 'REQUEST_FOR_ADVICE', 'filter-type-request-for-advice'],
    ['closingSoon', 'true', 'filter-closingSoon-true']
  ])('%s %s gives %s', (name, value, expected) => {
    expect(getFilterInputId(name, value)).toBe(expected)
  })
})

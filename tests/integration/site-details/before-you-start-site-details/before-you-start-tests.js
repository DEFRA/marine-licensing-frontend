import { getByRole, getByText } from '@testing-library/dom'
import { JSDOM } from 'jsdom'
import { statusCodes } from '~/src/server/common/constants/status-codes.js'

export function sharedBeforeYouStartSiteDetailsTests({
  request,
  projectName,
  heading,
  navLinks
}) {
  test('should display the before you start page with correct content', async () => {
    const { result, statusCode } = await request()

    expect(statusCode).toBe(statusCodes.ok)

    const { document } = new JSDOM(result).window

    expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
      heading
    )
    expect(document.title).toContain(heading)
    expect(getByText(document, projectName)).toBeInTheDocument()

    expect(
      getByRole(document, 'heading', { name: 'Before you start' })
    ).toBeInTheDocument()
    expect(
      getByRole(document, 'heading', { name: 'Providing site locations' })
    ).toBeInTheDocument()
    expect(
      getByRole(document, 'heading', { name: 'Defining the site boundary' })
    ).toBeInTheDocument()
    expect(
      getByRole(document, 'heading', {
        name: 'Applications with multiple sites'
      })
    ).toBeInTheDocument()
    expect(
      getByText(
        document,
        'You need to give separate location details for each site if your application has multiple sites.'
      )
    ).toBeInTheDocument()

    expect(
      getByRole(document, 'button', { name: 'Continue' })
    ).toBeInTheDocument()
    expect(getByRole(document, 'link', { name: 'Back' })).toBeInTheDocument()
  })

  test('should have correct navigation links', async () => {
    const { result } = await request()

    const { document } = new JSDOM(result).window

    const continueButton = getByRole(document, 'button', { name: 'Continue' })
    expect(continueButton).toHaveAttribute('href', navLinks.continueHref)

    const backLink = getByRole(document, 'link', { name: 'Back' })
    expect(backLink).toHaveAttribute('href', navLinks.backHref)
  })

  test('should display all required content sections in structured lists', async () => {
    const { result } = await request()

    const { document } = new JSDOM(result).window

    expect(
      getByRole(document, 'heading', { name: 'Before you start' })
    ).toBeInTheDocument()
    expect(
      getByRole(document, 'heading', { name: 'Providing site locations' })
    ).toBeInTheDocument()
    expect(
      getByRole(document, 'heading', { name: 'Defining the site boundary' })
    ).toBeInTheDocument()

    expect(getByText(document, 'site name')).toBeInTheDocument()

    expect(
      getByText(document, 'upload a shapefile or KML file with the coordinates')
    ).toBeInTheDocument()
    expect(
      getByText(document, 'enter the coordinates manually')
    ).toBeInTheDocument()

    expect(
      getByText(
        document,
        "We'll use a site name for each area in your file if one is included."
      )
    ).toBeInTheDocument()
    expect(
      getByText(
        document,
        'For shapefiles, put the name in a column such as ‘Name’ or ‘Site_name’ for each area. For KML files, use the name of each place.'
      )
    ).toBeInTheDocument()
  })

  test('should have properly structured lists for accessibility', async () => {
    const { result } = await request()

    const { document } = new JSDOM(result).window

    const lists = document.querySelectorAll('ul.govuk-list--bullet')

    expect(lists[0]).toContainElement(getByText(document, 'site name'))
    expect(lists[1]).toContainElement(
      getByText(document, 'upload a shapefile or KML file with the coordinates')
    )
  })
}

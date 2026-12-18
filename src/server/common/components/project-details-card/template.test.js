import {
  renderComponent,
  renderComponentJSDOM
} from '#src/server/test-helpers/component-helpers.js'
import { getByRole } from '@testing-library/dom'
import { validateProjectDetails } from '#tests/integration/shared/summary-card-validators.js'

describe('Project Details Card Component', () => {
  let $component

  describe('With Change links (isReadOnly: false)', () => {
    beforeEach(() => {
      $component = renderComponent('project-details-card', {
        projectName: 'Test Marine Project',
        mcmsContext: {
          activity: {
            label: 'Deposit of a substance or object',
            purpose: 'Deposit purposes'
          },
          articleCode: '17',
          pdfDownloadUrl:
            'https://marinelicensingtest.marinemanagement.org.uk/mmofox5uat/journey…',
          isDownloadablePdf: true
        },
        isReadOnly: false,
        isApplicantView: true
      })
    })

    test('Should render project details card component', () => {
      expect($component('#project-details-card')).toHaveLength(1)
    })

    test('Should display project name', () => {
      const htmlContent = $component.html()
      expect(htmlContent).toContain('Test Marine Project')
    })

    test('Should show Change link when not read-only', () => {
      expect(
        $component('.govuk-summary-list__actions a').text().trim()
      ).toContain('Change')
    })

    test('Should have correct card title', () => {
      expect($component('.govuk-summary-card__title').text().trim()).toBe(
        'Project summary'
      )
    })

    test('Should not show guidance text when showGuidance is not set', () => {
      const htmlContent = $component.html()
      expect(htmlContent).not.toContain('If you need to change any of your')
      expect(htmlContent).not.toContain(
        'Delete this project from your projects'
      )
      expect(htmlContent).not.toContain('Restart the process by checking')
    })

    test('Should display all activity detail rows', () => {
      const htmlContent = $component.html()
      expect(htmlContent).toContain('Type of activity')
      expect(htmlContent).toContain('Deposit of a substance or object')
      expect(htmlContent).toContain('Why this activity is exempt')
      expect(htmlContent).toContain(
        "Based on your answers from 'Check if you need a marine licence', your activity is exempt"
      )
      expect(htmlContent).toContain(
        'Article 17 of the Marine Licensing (Exempted Activities) Order 2011 (opens in new tab)'
      )
      expect(htmlContent).toContain(
        "Your answers from 'Check if you need a marine licence'"
      )
      expect(htmlContent).toContain('Download a copy of your answers (PDF)')
    })
  })

  describe('Read-only mode (isReadOnly: true)', () => {
    beforeEach(() => {
      $component = renderComponent('project-details-card', {
        projectName: 'Test Marine Project',
        isReadOnly: true
      })
    })

    test('Should render project details card component', () => {
      expect($component('#project-details-card')).toHaveLength(1)
    })

    test('Should not display project name', () => {
      const htmlContent = $component.html()
      expect(htmlContent).not.toContain('Test Marine Project')
    })

    test('Should not show Change link when read-only', () => {
      expect($component('.govuk-summary-card__actions')).toHaveLength(0)
    })

    test('Should have correct card title', () => {
      expect($component('.govuk-summary-card__title').text().trim()).toBe(
        'Project summary'
      )
    })
  })

  describe('MCMS details', () => {
    it('Should not display the activity details section if no MCMS context', () => {
      $component = renderComponent('project-details-card', {
        projectName: 'Test Marine Project',
        mcmsContext: { iatQueryString: 'test' },
        isReadOnly: false,
        isApplicantView: true
      })
      const htmlContent = $component.html()
      expect(htmlContent).not.toContain('Type of activity')
    })

    describe('Applicant view', () => {
      test('Should display MCMS context without guidance text', () => {
        const document = renderComponentJSDOM('project-details-card', {
          projectName: 'Test Marine Project',
          mcmsContext: {
            activity: {
              label: 'Deposit of a substance or object',
              purpose: 'Scientific research purposes'
            },
            articleCode: '17',
            pdfDownloadUrl:
              'https://marinelicensingtest.marinemanagement.org.uk/mmofox5uat/journey…',
            isDownloadablePdf: true
          },
          isReadOnly: true,
          isApplicantView: true
        })
        expect(
          getByRole(document, 'heading', {
            level: 2,
            name: 'Project summary'
          })
        ).toBeInTheDocument()
        validateProjectDetails(document, {
          projectDetails: {
            'Type of activity': 'Deposit of a substance or object',
            'The purpose of the activity': 'Scientific research purposes',
            'Why this activity is exempt':
              "Based on your answers from 'Check if you need a marine licence', your activity is exempt under Article 17 of the Marine Licensing (Exempted Activities) Order 2011 (opens in new tab)",
            "Your answers from 'Check if you need a marine licence'": [
              'Download a copy of your answers (PDF)'
            ]
          }
        })
      })

      test('Should display the purpose and legislation link for article 25ZA', () => {
        const document = renderComponentJSDOM('project-details-card', {
          projectName: 'Test Marine Project',
          mcmsContext: {
            activity: {
              label: 'Construction',
              purpose:
                'Replacement of existing swinging mooring with advanced mooring system'
            },
            articleCode: '25ZA',
            pdfDownloadUrl:
              'https://marinelicensingtest.marinemanagement.org.uk/mmofox5uat/journey…',
            isDownloadablePdf: true
          },
          isReadOnly: true,
          isApplicantView: true
        })
        validateProjectDetails(document, {
          projectDetails: {
            'The purpose of the activity':
              'Replacement of existing swinging mooring with advanced mooring system'
          }
        })
        expect(
          getByRole(document, 'link', {
            name: 'Article 25ZA of the Marine Licensing (Exempted Activities) Order 2011 (opens in new tab)'
          })
        ).toHaveAttribute(
          'href',
          'https://www.legislation.gov.uk/uksi/2011/409/article/25ZA'
        )
      })

      test('Should display guidance text when showGuidance is true', () => {
        const document = renderComponentJSDOM('project-details-card', {
          projectName: 'Test Marine Project',
          mcmsContext: {
            activity: {
              label: 'Deposit of a substance or object',
              purpose: 'Scientific research purposes'
            },
            articleCode: '17',
            pdfDownloadUrl:
              'https://marinelicensingtest.marinemanagement.org.uk/mmofox5uat/journey…',
            isDownloadablePdf: true
          },
          isReadOnly: true,
          isApplicantView: true,
          showGuidance: true
        })
        validateProjectDetails(document, {
          projectDetails: {
            'Type of activity': 'Deposit of a substance or object',
            'The purpose of the activity': 'Scientific research purposes',
            'Why this activity is exempt':
              "Based on your answers from 'Check if you need a marine licence', your activity is exempt under Article 17 of the Marine Licensing (Exempted Activities) Order 2011 (opens in new tab)",
            "Your answers from 'Check if you need a marine licence'": [
              'Download a copy of your answers (PDF)',
              "If you need to change any of your 'Check if you need a marine licence' answers:",
              'Delete this project from your projects.',
              'Restart the process by checking if you need a marine licence.'
            ]
          }
        })
      })
    })

    describe('Internal user or public view', () => {
      test('Should display MCMS context', () => {
        const document = renderComponentJSDOM('project-details-card', {
          projectName: 'Test Marine Project',
          mcmsContext: {
            activity: {
              label: 'Deposit of a substance or object',
              purpose: 'Scientific research purposes'
            },
            articleCode: '17',
            pdfDownloadUrl:
              'https://marinelicensingtest.marinemanagement.org.uk/mmofox5uat/journey…',
            isDownloadablePdf: true
          },
          isReadOnly: true,
          isApplicantView: false
        })
        expect(
          getByRole(document, 'heading', {
            level: 2,
            name: 'Project summary'
          })
        ).toBeInTheDocument()
        validateProjectDetails(document, {
          projectDetails: {
            'Type of activity': 'Deposit of a substance or object',
            'The purpose of the activity': 'Scientific research purposes',
            'Why this activity is exempt':
              "Based on the applicant's answers, their activity is exempt under Article 17 of the Marine Licensing (Exempted Activities) Order 2011 (opens in new tab)",
            "The applicant's answers from 'Check if you need a marine licence'":
              ['Download a copy of their answers (PDF)']
          }
        })
      })
    })
    describe('IAT answers link', () => {
      const OUR_URL =
        'https://get-permission-for-marine-work.defra.gov.uk/journey/self-service/outcome-document/BBBBBBBBBBBBBBBBBBBBBB'

      test('renders a downloadable PDF link for an MCMS document', () => {
        const $ = renderComponent('project-details-card', {
          projectName: 'Test Marine Project',
          mcmsContext: {
            activity: { label: 'Deposit of a substance or object' },
            articleCode: '17',
            pdfDownloadUrl:
              'https://marinelicensingtest.marinemanagement.org.uk/mmofox5uat/journey/self-service/outcome-document/123',
            isDownloadablePdf: true
          },
          isReadOnly: true,
          isApplicantView: true
        })
        const html = $.html()
        expect(html).toContain('Download a copy of your answers (PDF)')
        expect(html).not.toContain('View answers (opens in a new tab)')
        const $link = $('a:contains("Download a copy")')
        expect($link.attr('target')).toBeUndefined()
      })

      test('renders a new-tab "View answers" link for our own answers page', () => {
        const $ = renderComponent('project-details-card', {
          projectName: 'Test Marine Project',
          mcmsContext: {
            activity: { label: 'Deposit of a substance or object' },
            articleCode: '17',
            pdfDownloadUrl: OUR_URL,
            isDownloadablePdf: false
          },
          isReadOnly: true,
          isApplicantView: true
        })
        const html = $.html()
        expect(html).toContain('View answers (opens in a new tab)')
        expect(html).not.toContain('Download a copy')
        const $link = $('a:contains("View answers")')
        expect($link.attr('target')).toBe('_blank')
        expect($link.attr('rel')).toBe('noopener noreferrer')
        expect($link.attr('href')).toBe(OUR_URL)
      })

      test('renders no answers link when pdfDownloadUrl is absent', () => {
        const $ = renderComponent('project-details-card', {
          projectName: 'Test Marine Project',
          mcmsContext: {
            activity: { label: 'Deposit of a substance or object' },
            articleCode: '17',
            isDownloadablePdf: false
          },
          isReadOnly: true,
          isApplicantView: true
        })
        const html = $.html()
        expect(html).not.toContain('View answers (opens in a new tab)')
        expect(html).not.toContain('Download a copy')
      })
    })

    describe('Activity purpose field', () => {
      test('Should render "The purpose of the activity" when purpose is provided', () => {
        $component = renderComponent('project-details-card', {
          projectName: 'Test Marine Project',
          mcmsContext: {
            activity: {
              label: 'Deposit of a substance or object',
              purpose: 'Scientific research purposes'
            },
            articleCode: '17',
            pdfDownloadUrl:
              'https://marinelicensingtest.marinemanagement.org.uk/mmofox5uat/journey…',
            isDownloadablePdf: true
          },
          isReadOnly: false,
          isApplicantView: true
        })

        const htmlContent = $component.html()
        expect(htmlContent).toContain('The purpose of the activity')
        expect(htmlContent).toContain('Scientific research purposes')
      })

      test('Should not render "The purpose of the activity" when purpose is not provided', () => {
        $component = renderComponent('project-details-card', {
          projectName: 'Test Marine Project',
          mcmsContext: {
            activity: {
              label: 'Deposit of a substance or object'
            },
            articleCode: '17',
            pdfDownloadUrl:
              'https://marinelicensingtest.marinemanagement.org.uk/mmofox5uat/journey…',
            isDownloadablePdf: true
          },
          isReadOnly: false,
          isApplicantView: true
        })

        const htmlContent = $component.html()
        expect(htmlContent).not.toContain('The purpose of the activity')
      })
    })
  })
})

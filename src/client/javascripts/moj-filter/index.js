import {
  FilterToggleButton,
  MultiSelect,
  SortableTable
} from '@ministryofjustice/frontend'
import { createAll, Radios } from 'govuk-frontend'

const FETCH_TIMEOUT_MS = 8000
const CLEAR_LINK_SELECTOR = '.moj-filter__heading-action a'

const SELECTED_FILTERS_SELECTOR = '.moj-filter__selected'
const TAG_SELECTOR = '.moj-filter__tag'
const FILTER_OPTIONS_ID = 'app-filter-options'

const DEFAULT_RESULTS_ID = 'app-project-results'
const DEFAULT_ROW_SELECTOR = '.app-project-row'
const DEFAULT_SHOW_VALUE = 'my-projects'

// Submissions tags rendered on a full page load have href="#" and no data
// attributes; leaving them unbound keeps that page's behaviour unchanged
const hasRemoveTarget = ($tag) =>
  Boolean(
    ($tag.dataset.field && $tag.dataset.value) ||
    $tag.getAttribute('href')?.length > 1
  )

export class MojFilter {
  constructor() {
    this.$root = document.querySelector('[data-module="moj-filter"]')

    if (!(this.$root instanceof HTMLDivElement)) {
      return
    }

    this.filterToggleButton = new FilterToggleButton(this.$root, {
      bigModeMediaQuery: '(min-width: 48.0625em)',
      startHidden: this.$root.dataset.startHidden !== 'false',
      toggleButton: {
        showText: 'Show filter',
        hideText: 'Hide filter',
        classes: 'govuk-button--secondary'
      },
      closeButton: {
        text: 'Close'
      }
    })

    // CSS only reveals the panel once this is set, so a slow-loading bundle never
    // leaves it visible before the toggle button has decided the correct state
    this.$root.classList.add('app-filter-ready')

    const {
      resultsId = DEFAULT_RESULTS_ID,
      rowSelector = DEFAULT_ROW_SELECTOR,
      defaultShow = DEFAULT_SHOW_VALUE,
      clearHref
    } = this.$root.dataset

    this.$form = this.$root.closest('form')
    this.resultsId = resultsId
    this.rowSelector = rowSelector
    this.defaultShow = defaultShow
    this.clearHref = clearHref ?? this.$form?.action
    this.$results = document.getElementById(resultsId)
    this.$status = document.getElementById(`${resultsId}-status`)
    this.$submitButton = this.$form?.querySelector('[type="submit"]')
    this.isSubmitting = false
    this.boundTags = new WeakSet()

    if (this.$form instanceof HTMLFormElement && this.$results) {
      this.$form.addEventListener('submit', (event) => this.onSubmit(event))
    }

    this.initClearFiltersLink()
    this.initSelectedFilterTags()
  }

  async onSubmit(event, { clear = false } = {}) {
    event.preventDefault()

    // Guard from a user submitting the form
    if (this.isSubmitting) {
      return
    }

    this.isSubmitting = true
    this.$submitButton?.setAttribute('disabled', 'disabled')

    const abortController = new AbortController()
    const timeout = setTimeout(() => abortController.abort(), FETCH_TIMEOUT_MS)

    try {
      const response = await fetch(this.$form.action, {
        method: 'POST',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        body: clear
          ? this.getHiddenInputValues()
          : new URLSearchParams(new FormData(this.$form)),
        signal: abortController.signal
      })

      if (!response.ok) {
        throw new Error(`Unexpected response from dashboard filter`)
      }

      const template = document.createElement('template')
      template.innerHTML = await response.text()

      const $newResults = template.content.getElementById(this.resultsId)
      this.$results.innerHTML = $newResults.innerHTML

      const $newSelectedFilters = template.content.querySelector(
        SELECTED_FILTERS_SELECTOR
      )

      const $selectedFilters = this.$root.querySelector(
        SELECTED_FILTERS_SELECTOR
      )

      if ($newSelectedFilters && $selectedFilters) {
        $selectedFilters.innerHTML = $newSelectedFilters.innerHTML
      }

      this.replaceFilterOptions(template)

      createAll(SortableTable, undefined, this.$results)
      createAll(MultiSelect, undefined, this.$results)

      this.initClearFiltersLink()
      this.announceResultCount()
      this.initSelectedFilterTags()
    } catch {
      // On failure, reset page or submit form without JS as a fallback
      if (clear) {
        window.location.assign(this.clearHref)
      } else {
        this.$form.submit()
      }
    } finally {
      clearTimeout(timeout)
      this.isSubmitting = false
      this.$submitButton?.removeAttribute('disabled')
    }
  }

  getHiddenInputValues() {
    const params = new URLSearchParams()

    for (const $input of this.$form.querySelectorAll('input[type="hidden"]')) {
      params.append($input.name, $input.value)
    }

    return params
  }

  replaceFilterOptions(template) {
    const $newOptions = template.content.getElementById(FILTER_OPTIONS_ID)
    const $options = document.getElementById(FILTER_OPTIONS_ID)

    if (!$newOptions || !$options) {
      return
    }

    $options.innerHTML = $newOptions.innerHTML

    createAll(Radios, undefined, $options)
  }

  initSelectedFilterTags() {
    const $selectedFilters = this.$root.querySelector(SELECTED_FILTERS_SELECTOR)
    if (!$selectedFilters) {
      return
    }

    for (const $tag of $selectedFilters.querySelectorAll(TAG_SELECTOR)) {
      if (!this.boundTags.has($tag) && hasRemoveTarget($tag)) {
        this.boundTags.add($tag)
        $tag.addEventListener('click', (event) => this.onTagRemove(event))
      }
    }
  }

  onTagRemove(event) {
    event.preventDefault()

    const $input = this.findTagInput(event.currentTarget)

    if ($input) {
      $input.checked = false
      this.$form.requestSubmit()
    }
  }

  findTagInput($tag) {
    const { field, value } = $tag.dataset

    if (field && value) {
      return this.$form.querySelector(
        `input[name="${field}"][value="${value}"]`
      )
    }

    // Tags rendered by the MOJ filter macro can't carry data attributes, so
    // they link to the id of the input they remove instead
    const id = $tag.getAttribute('href')?.replace(/^#/, '')
    return id ? document.getElementById(id) : null
  }

  initClearFiltersLink() {
    const $clearLink = this.$root.querySelector(CLEAR_LINK_SELECTOR)

    if (!$clearLink) {
      return
    }

    $clearLink.addEventListener('click', async (event) => {
      event.preventDefault()

      this.resetForm()
      await this.onSubmit(event, { clear: true })
    })
  }

  resetForm() {
    const $defaultShowRadio = this.$form.querySelector(
      `input[name="show"][value="${this.defaultShow}"]`
    )

    if ($defaultShowRadio) {
      $defaultShowRadio.checked = true
    }

    for (const $checkbox of this.$form.querySelectorAll(
      'input[type="checkbox"]'
    )) {
      $checkbox.checked = false
    }
  }

  announceResultCount() {
    // Accessibility to allow screen readers to announce the results of a fetch
    const count = this.$results.querySelectorAll(this.rowSelector).length
    this.$status.textContent = count === 1 ? '1 result' : `${count} results`
  }

  static moduleName = 'moj-filter'
}

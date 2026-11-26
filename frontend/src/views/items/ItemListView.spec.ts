import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createWebHistory } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import { axe } from 'vitest-axe'

import i18n from '@/locales'
import * as itemsApi from '@/api/items'
import { useAuthStore } from '@/stores/auth'
import ItemListView from './ItemListView.vue'

vi.mock('@/api/items')

const items = [
  {
    inventoryNumber: '000001',
    name: 'Drill',
    description: '',
    imagePath: null,
    category: 'Tools',
    location: 'A1',
    amount: 1,
    electricalAppliance: true,
    note: '',
  },
]

function makeRouter() {
  return createRouter({
    history: createWebHistory(),
    routes: [
      { path: '/items', component: ItemListView },
      { path: '/items/new', component: { template: '<div />' } },
      { path: '/items/:inventoryNumber', component: { template: '<div />' } },
    ],
  })
}

describe('ItemListView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    vi.mocked(itemsApi.listItems).mockResolvedValue(items)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders item cards for the fetched items', async () => {
    const authStore = useAuthStore()
    authStore.token = 'jwt'
    authStore.role = 'student'
    const router = makeRouter()
    await router.push('/items')
    await router.isReady()
    const wrapper = mount(ItemListView, { global: { plugins: [i18n, router] } })
    await flushPromises()

    expect(wrapper.text()).toContain('Drill')
  })

  it('shows the create button for admin/logistics but not for a student', async () => {
    const authStore = useAuthStore()
    authStore.token = 'jwt'
    authStore.role = 'student'
    const router = makeRouter()
    await router.push('/items')
    await router.isReady()
    const studentWrapper = mount(ItemListView, { global: { plugins: [i18n, router] } })
    await flushPromises()
    expect(studentWrapper.text()).not.toContain('New item')

    authStore.role = 'admin'
    const adminWrapper = mount(ItemListView, { global: { plugins: [i18n, router] } })
    await flushPromises()
    expect(adminWrapper.text()).toContain('New item')
  })

  it('debounces the search query and refetches with the new term', async () => {
    vi.useFakeTimers()
    const authStore = useAuthStore()
    authStore.token = 'jwt'
    authStore.role = 'student'
    const router = makeRouter()
    await router.push('/items')
    await router.isReady()
    const wrapper = mount(ItemListView, { global: { plugins: [i18n, router] } })
    await flushPromises()
    vi.mocked(itemsApi.listItems).mockClear()

    await wrapper.get('input[type="search"]').setValue('drill')
    vi.advanceTimersByTime(300)
    await flushPromises()

    expect(itemsApi.listItems).toHaveBeenCalledWith({ search: 'drill', category: '' })
  })

  it('refetches immediately when the category filter changes', async () => {
    const authStore = useAuthStore()
    authStore.token = 'jwt'
    authStore.role = 'student'
    const router = makeRouter()
    await router.push('/items')
    await router.isReady()
    const wrapper = mount(ItemListView, { global: { plugins: [i18n, router] } })
    await flushPromises()
    vi.mocked(itemsApi.listItems).mockClear()

    await wrapper.get('select').setValue('Tools')
    await flushPromises()

    expect(itemsApi.listItems).toHaveBeenCalledWith({ search: '', category: 'Tools' })
  })

  it('has no detectable accessibility violations', async () => {
    const authStore = useAuthStore()
    authStore.token = 'jwt'
    authStore.role = 'admin'
    const router = makeRouter()
    await router.push('/items')
    await router.isReady()
    const wrapper = mount(ItemListView, { global: { plugins: [i18n, router] } })
    await flushPromises()
    const results = await axe(wrapper.element, { rules: { region: { enabled: false } } })
    expect(results).toHaveNoViolations()
  })

  it('has select all checkbox in list view header', async () => {
    const authStore = useAuthStore()
    authStore.token = 'jwt'
    authStore.role = 'student'
    const router = makeRouter()
    await router.push('/items')
    await router.isReady()
    const wrapper = mount(ItemListView, { global: { plugins: [i18n, router] } })
    await flushPromises()

    const selectAllCheckbox = wrapper.find('.bg-brut-yellow input[type="checkbox"]')
    expect(selectAllCheckbox.exists()).toBe(true)
  })

  it('selects all items when clicking the select all checkbox', async () => {
    const authStore = useAuthStore()
    authStore.token = 'jwt'
    authStore.role = 'student'
    const router = makeRouter()
    await router.push('/items')
    await router.isReady()
    const wrapper = mount(ItemListView, { global: { plugins: [i18n, router] } })
    await flushPromises()

    const selectAllCheckbox = wrapper.find('.bg-brut-yellow input[type="checkbox"]')
    expect(selectAllCheckbox.exists()).toBe(true)

    await selectAllCheckbox.setValue(true)
    await flushPromises()

    const itemCheckboxes = wrapper.findAll('input[type="checkbox"]')
    expect(itemCheckboxes).toHaveLength(2)
    expect(itemCheckboxes[1].element.checked).toBe(true)
  })

  it('deselects all items when unchecking the select all checkbox', async () => {
    const authStore = useAuthStore()
    authStore.token = 'jwt'
    authStore.role = 'student'
    const router = makeRouter()
    await router.push('/items')
    await router.isReady()
    const wrapper = mount(ItemListView, { global: { plugins: [i18n, router] } })
    await flushPromises()

    const selectAllCheckbox = wrapper.find('.bg-brut-yellow input[type="checkbox"]')
    const checkboxes = wrapper.findAll('input[type="checkbox"]')
    const itemCheckbox = checkboxes[1]

    await selectAllCheckbox.setValue(true)
    await flushPromises()

    expect(itemCheckbox.element.checked).toBe(true)

    await selectAllCheckbox.setValue(false)
    await flushPromises()

    expect(itemCheckbox.element.checked).toBe(false)
  })

  it('renders CSV export button for all users', async () => {
    const authStore = useAuthStore()
    authStore.token = 'jwt'
    authStore.role = 'student'
    const router = makeRouter()
    await router.push('/items')
    await router.isReady()
    const wrapper = mount(ItemListView, { global: { plugins: [i18n, router] } })
    await flushPromises()

    expect(wrapper.text()).toContain('Export CSV')
  })

  it('renders XLSX export button for all users', async () => {
    const authStore = useAuthStore()
    authStore.token = 'jwt'
    authStore.role = 'student'
    const router = makeRouter()
    await router.push('/items')
    await router.isReady()
    const wrapper = mount(ItemListView, { global: { plugins: [i18n, router] } })
    await flushPromises()

    expect(wrapper.text()).toContain('Export XLSX')
  })
})

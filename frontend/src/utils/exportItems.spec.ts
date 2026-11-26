import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { exportItemsToCsv, exportItemsToXlsx } from './exportItems'
import type { Item } from '@/types'

const mockItems: Item[] = [
  {
    inventoryNumber: '000001',
    name: 'Drill',
    description: 'A powerful drill',
    imagePath: null,
    category: 'Tools',
    location: 'A1',
    amount: 1,
    electricalAppliance: true,
    note: 'Well maintained',
    manufacturer: 'Bosch',
    serialNumber: 'SN123',
    lastTechnicalInspectionDate: '2024-01-01',
    lastElectricalInspectionDate: '2024-01-15',
    dateOfPurchase: '2023-01-01',
    price: 100.5,
    resolutionNumber: 'RES-001',
  },
  {
    inventoryNumber: '000002',
    name: 'Hammer',
    description: 'A standard hammer',
    imagePath: null,
    category: 'Tools',
    location: 'A2',
    amount: 3,
    electricalAppliance: false,
    note: '',
  },
]

describe('exportItems', () => {
  beforeEach(() => {
    global.URL.createObjectURL = vi.fn(() => 'blob:url')
    global.URL.revokeObjectURL = vi.fn()
    document.body.appendChild = vi.fn()
    document.body.removeChild = vi.fn()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('exportItemsToCsv', () => {
    it('generates CSV with headers', () => {
      const mockClick = vi.fn()
      const mockLink = {
        setAttribute: vi.fn(),
        style: {},
        click: mockClick,
      }
      vi.spyOn(document, 'createElement').mockReturnValue(mockLink as unknown as HTMLAnchorElement)

      exportItemsToCsv(mockItems)

      expect(mockLink.setAttribute).toHaveBeenCalledWith('download', expect.stringContaining('.csv'))
      expect(mockClick).toHaveBeenCalled()
    })

    it('includes inventory in filename', () => {
      const mockClick = vi.fn()
      const mockLink = {
        setAttribute: vi.fn(),
        style: {},
        click: mockClick,
      }
      vi.spyOn(document, 'createElement').mockReturnValue(mockLink as unknown as HTMLAnchorElement)

      exportItemsToCsv(mockItems)

      expect(mockLink.setAttribute).toHaveBeenCalledWith(
        'download',
        expect.stringMatching(/^inventory_\d{4}-\d{2}-\d{2}\.csv$/),
      )
    })

    it('escapes CSV values with special characters', () => {
      const itemsWithSpecialChars: Item[] = [
        {
          inventoryNumber: '000003',
          name: 'Tool, with comma',
          description: 'Description with "quotes"',
          imagePath: null,
          category: 'Tools',
          location: 'A3',
          amount: 1,
          electricalAppliance: false,
          note: '',
        },
      ]

      const mockBlobContent: string[] = []
      vi.spyOn(global, 'Blob').mockImplementation((parts) => {
        mockBlobContent.push(...(parts as string[]))
        return {} as Blob
      })

      const mockLink = {
        setAttribute: vi.fn(),
        style: {},
        click: vi.fn(),
      }
      vi.spyOn(document, 'createElement').mockReturnValue(mockLink as unknown as HTMLAnchorElement)

      exportItemsToCsv(itemsWithSpecialChars)

      expect(mockBlobContent[0]).toContain('"Tool, with comma"')
      expect(mockBlobContent[0]).toContain('"Description with ""quotes"""')
    })

    it('handles null and undefined values', () => {
      const itemsWithNulls: Item[] = [
        {
          inventoryNumber: '000004',
          name: 'Test',
          description: '',
          imagePath: null,
          category: 'Tools',
          location: 'A4',
          amount: 1,
          electricalAppliance: false,
          note: '',
        },
      ]

      const mockBlobContent: string[] = []
      vi.spyOn(global, 'Blob').mockImplementation((parts) => {
        mockBlobContent.push(...(parts as string[]))
        return {} as Blob
      })

      const mockLink = {
        setAttribute: vi.fn(),
        style: {},
        click: vi.fn(),
      }
      vi.spyOn(document, 'createElement').mockReturnValue(mockLink as unknown as HTMLAnchorElement)

      exportItemsToCsv(itemsWithNulls)

      expect(mockBlobContent[0]).not.toContain('null')
      expect(mockBlobContent[0]).not.toContain('undefined')
    })
  })

  describe('exportItemsToXlsx', () => {
    it('generates XLSX file with inventory in filename', async () => {
      const mockWriteFile = vi.fn()
      const mockUtils = {
        json_to_sheet: vi.fn(() => ({})),
        book_new: vi.fn(() => ({})),
        book_append_sheet: vi.fn(() => ({})),
      }
      const mockXLSX = {
        utils: mockUtils,
        writeFile: mockWriteFile,
        default: mockXLSX,
      }

      vi.mock('xlsx', () => mockXLSX)

      await exportItemsToXlsx(mockItems)

      expect(mockUtils.json_to_sheet).toHaveBeenCalled()
      expect(mockWriteFile).toHaveBeenCalledWith(
        expect.anything(),
        expect.stringMatching(/^inventory_\d{4}-\d{2}-\d{2}\.xlsx$/),
      )
    })

    it('uses correct sheet name', async () => {
      const mockWriteFile = vi.fn()
      const mockWorksheet = {}
      const mockWorkbook = {}
      const mockUtils = {
        json_to_sheet: vi.fn(() => mockWorksheet),
        book_new: vi.fn(() => mockWorkbook),
        book_append_sheet: vi.fn((wb, ws, name) => {
          expect(name).toBe('Items')
          return wb
        }),
      }
      const mockXLSX = {
        utils: mockUtils,
        writeFile: mockWriteFile,
        default: mockXLSX,
      }

      vi.mock('xlsx', () => mockXLSX)

      await exportItemsToXlsx(mockItems)

      expect(mockUtils.book_append_sheet).toHaveBeenCalledWith(mockWorkbook, mockWorksheet, 'Items')
    })
  })
})

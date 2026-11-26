import type { Item } from '@/types'

/**
 * Column definitions for export. Maps to Item properties.
 * Order matches the table columns in ItemListView for consistency.
 */
const EXPORT_COLUMNS = [
  { key: 'inventoryNumber', header: 'Inventory Number' },
  { key: 'name', header: 'Name' },
  { key: 'category', header: 'Category' },
  { key: 'location', header: 'Location' },
  { key: 'amount', header: 'Amount' },
  { key: 'description', header: 'Description' },
  { key: 'manufacturer', header: 'Manufacturer' },
  { key: 'serialNumber', header: 'Serial Number' },
  { key: 'lastTechnicalInspectionDate', header: 'Last Technical Inspection' },
  { key: 'lastElectricalInspectionDate', header: 'Last Electrical Inspection' },
  { key: 'dateOfPurchase', header: 'Date of Purchase' },
  { key: 'price', header: 'Price' },
  { key: 'resolutionNumber', header: 'Resolution Number' },
  { key: 'note', header: 'Note' },
  { key: 'electricalAppliance', header: 'Electrical Appliance' },
] as const

/**
 * Escapes a CSV value by wrapping it in quotes if it contains commas, quotes, or newlines.
 */
function escapeCsvValue(value: unknown): string {
  if (value === null || value === undefined) {
    return ''
  }
  const stringValue = String(value)
  if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
    return `"${stringValue.replace(/"/g, '""')}"`
  }
  return stringValue
}

/**
 * Converts items to CSV format and triggers download.
 */
export function exportItemsToCsv(items: Item[]): void {
  const headers = EXPORT_COLUMNS.map((col) => col.header).join(',')
  const rows = items.map((item) =>
    EXPORT_COLUMNS.map((col) => escapeCsvValue(item[col.key as keyof Item])).join(','),
  )
  const csvContent = [headers, ...rows].join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.setAttribute('href', url)
  link.setAttribute('download', `inventory_${new Date().toISOString().slice(0, 10)}.csv`)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Converts items to XLSX format and triggers download.
 * Uses dynamic import to load the xlsx library for better tree-shaking.
 */
export async function exportItemsToXlsx(items: Item[]): Promise<void> {
  // Dynamic import of xlsx library
  const XLSX = await import('xlsx')

  // Prepare data for XLSX - map items to objects with header keys
  const worksheetData = items.map((item) => {
    const row: Record<string, unknown> = {}
    EXPORT_COLUMNS.forEach((col) => {
      row[col.header] = item[col.key as keyof Item]
    })
    return row
  })

  const worksheet = XLSX.utils.json_to_sheet(worksheetData)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Items')

  // Generate XLSX file and trigger download
  XLSX.writeFile(workbook, `inventory_${new Date().toISOString().slice(0, 10)}.xlsx`)
}

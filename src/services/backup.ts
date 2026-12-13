import * as XLSX from 'xlsx';
import { Settings, Product, Sale, Debtor } from '@/types';
import { formatDate } from '@/lib/utils';
import { EXPORT_FILE_PREFIX } from '@/lib/storeConfig';
import path from 'path';

interface BackupData {
  products: Product[];
  sales: Sale[];
  debtors: Debtor[];
  settings: Settings;
}

export class BackupService {
  private static instance: BackupService;
  private backupInterval: NodeJS.Timeout | null = null;

  private constructor() {}

  static getInstance(): BackupService {
    if (!BackupService.instance) {
      BackupService.instance = new BackupService();
    }
    return BackupService.instance;
  }

  private async saveToFile(data: any, filePath: string): Promise<void> {
    try {
      const jsonString = JSON.stringify(data, null, 2);
      const result = await window.electron.backup.saveFile(jsonString, filePath);
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to save backup');
      }
    } catch (error) {
      console.error('Error saving backup:', error);
      throw error;
    }
  }

  private async createExcelExport(data: BackupData, filePath: string): Promise<void> {
    try {
      const workbook = XLSX.utils.book_new();

      // Products worksheet
      const productsWs = XLSX.utils.json_to_sheet(data.products.map(p => ({
        ID: p.id,
        Name: p.name,
        Description: p.description,
        Category: p.category,
        'Purchase Price': p.purchasePrice,
        'Selling Price': p.sellingPrice,
        Quantity: p.quantity,
        'Expiry Date': p.expiryDate,
        Barcode: p.barcode
      })));
      XLSX.utils.book_append_sheet(workbook, productsWs, 'Products');

      // Sales worksheet
      const salesWs = XLSX.utils.json_to_sheet(data.sales.map(s => ({
        ID: s.id,
        Date: s.date,
        Time: s.timestamp,
        Total: s.total,
        Profit: s.profit,
        'Profit Margin': s.profitMargin,
        Customer: s.debtorName || 'Cash Customer',
        Type: s.isCredit ? 'Credit' : 'Cash',
        Status: s.isRefund ? 'Refund' : s.isReplacement ? 'Replacement' : 'Completed',
        'Paid Amount': s.paidAmount,
        'Remaining Amount': s.remainingAmount,
        Items: s.items?.map(i => `${i.productName} (×${i.quantity})`).join(', ')
      })));
      XLSX.utils.book_append_sheet(workbook, salesWs, 'Sales');

      // Debtors worksheet
      const debtorsWs = XLSX.utils.json_to_sheet(data.debtors.map(d => ({
        ID: d.id,
        Name: d.name,
        'Total Debt': d.totalDebt,
        'Total Amount': d.totalAmount,
        'Paid Amount': d.paidAmount,
        'Remaining Amount': d.remainingAmount,
        'Sales Count': d.sales.length
      })));
      XLSX.utils.book_append_sheet(workbook, debtorsWs, 'Debtors');

      // Convert workbook to buffer
      const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
      await window.electron.backup.saveFile(excelBuffer, filePath);
    } catch (error) {
      console.error('Error creating Excel export:', error);
      throw error;
    }
  }

  async performBackup(settings: Settings): Promise<void> {
    try {
      // Generate timestamp for the backup file
      const timestamp = formatDate(new Date(), 'DD-MM-YYYY-HH-mm');
      const backupDir = settings.backup.savePath;

      // Get data from localStorage
      const data: BackupData = {
        products: JSON.parse(localStorage.getItem('products') || '[]'),
        sales: JSON.parse(localStorage.getItem('sales') || '[]'),
        debtors: JSON.parse(localStorage.getItem('debtors') || '[]'),
        settings,
      };

      // Save JSON backup
      const jsonFilePath = path.join(backupDir, `${EXPORT_FILE_PREFIX}-backup-${timestamp}.json`);
      await this.saveToFile(data, jsonFilePath);

      // Create Excel export if enabled
      if (settings.backup.includeExcelExport) {
        const excelFilePath = path.join(backupDir, `${EXPORT_FILE_PREFIX}-backup-${timestamp}.xlsx`);
        await this.createExcelExport(data, excelFilePath);
      }

      // Update last backup time
      const newSettings = {
        ...settings,
        backup: {
          ...settings.backup,
          lastBackup: new Date().toISOString(),
        },
      };
      localStorage.setItem('settings', JSON.stringify(newSettings));

    } catch (error) {
      console.error('Backup failed:', error);
      throw error;
    }
  }

  startAutoBackup(settings: Settings): void {
    if (this.backupInterval) {
      clearInterval(this.backupInterval);
    }

    if (!settings.backup.isEnabled) return;

    let intervalMs: number;
    switch (settings.backup.interval) {
      case 'daily':
        intervalMs = 24 * 60 * 60 * 1000;
        break;
      case 'weekly':
        intervalMs = 7 * 24 * 60 * 60 * 1000;
        break;
      case 'monthly':
        intervalMs = 30 * 24 * 60 * 60 * 1000;
        break;
      case 'custom':
        intervalMs = (settings.backup.customDays || 1) * 24 * 60 * 60 * 1000;
        break;
      default:
        intervalMs = 24 * 60 * 60 * 1000;
    }

    this.backupInterval = setInterval(() => {
      this.performBackup(settings);
    }, intervalMs);
  }

  stopAutoBackup(): void {
    if (this.backupInterval) {
      clearInterval(this.backupInterval);
      this.backupInterval = null;
    }
  }
} 
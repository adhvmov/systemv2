import { useState } from 'react';
import { Moon, Sun, Mail, Package, Download, Upload, Save, Globe, Eye, EyeOff, FileText, AlertTriangle, Trash2 } from 'lucide-react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SettingCard } from '@/components/ui/setting-card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable, { UserOptions } from 'jspdf-autotable';
import { configureArabicFont, formatRTLText } from '@/lib/arabicFont';
import { cn } from '@/lib/utils';
import { formatSaleItemQuantity, getInventoryValue, getSaleItemRevenue, formatWeightStock, isWeightProduct, parseStockInput } from '@/lib/weightUtils';
import { EXPORT_FILE_PREFIX, STORE_NAME, STORE_PHONE } from '@/lib/storeConfig';

// Define interfaces
interface Product {
  id: string;
  name: string;
  barcode: string;
  description: string;
  category: string;
  purchasePrice: number;
  sellingPrice: number;
  quantity: number;
  saleType?: 'unit' | 'weight';
  expiryDate?: string;
  image?: string;
}

interface Supplier {
  id: string;
  name: string;
  phone: string;
  address: string;
  totalPurchases: number;
  outstandingBalance: number;
}

interface Debtor {
  id: string;
  name: string;
  totalDebt: number;
  sales: any[];
}

interface TableConfig extends Partial<UserOptions> {
  styles: {
    fontSize: number;
    halign: string;
    cellPadding: number;
    font: string;
    textColor: [number, number, number];
    lineWidth: number;
  };
  headStyles: {
    fillColor: [number, number, number];
    textColor: number;
    font: string;
    halign: string;
  };
  bodyStyles: {
    font: string;
  };
  columnStyles: {
    [key: number]: { halign: string };
  };
  margin: { right: number } | { left: number };
  didParseCell: (data: any) => void;
}

interface SettingsProps {
  darkMode: boolean;
  setDarkMode: (value: boolean) => void;
}

export const Settings = ({ darkMode, setDarkMode }: SettingsProps) => {
  const [settings, setSettings] = useLocalStorage('settings', {
    minStockThreshold: 5,
    language: 'en',
    autoBackup: false,
  });

  const [products, setProducts] = useLocalStorage<Product[]>('products', []);
  const [sales, setSales] = useLocalStorage('sales', []);
  const [debtors, setDebtors] = useLocalStorage<Debtor[]>('debtors', []);
  const [expenses, setExpenses] = useLocalStorage('expenses', []);
  const [suppliers, setSuppliers] = useLocalStorage<Supplier[]>('suppliers', []);
  const [invoices, setInvoices] = useLocalStorage('supplier-invoices', []);
  const [exportDateRange, setExportDateRange] = useState('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  const [formData, setFormData] = useState(settings);
  const [showAlert, setShowAlert] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [alertType, setAlertType] = useState<'success' | 'error'>('success');

  // Add texts object for translations
  const texts = {
    general: settings.language === 'ar' ? 'عام' : 'General',
    preferences: settings.language === 'ar' ? 'التفضيلات' : 'Preferences',
    security: settings.language === 'ar' ? 'الأمان' : 'Security',
    dataManagement: settings.language === 'ar' ? 'إدارة البيانات' : 'Data Management',
    lowStockThreshold: settings.language === 'ar' ? 'حد المخزون المنخفض' : 'Low Stock Threshold',
    setMinStockLevel: settings.language === 'ar' ? 'تعيين الحد الأدنى للمخزون' : 'Set minimum stock level',
    stockAlertMessage: settings.language === 'ar' ? 'تنبيه عندما يقل مخزون المنتج عن هذا الرقم' : 'Alert when product stock falls below this number',
    darkMode: settings.language === 'ar' ? 'الوضع الداكن' : 'Dark Mode',
    darkModeDesc: settings.language === 'ar' ? 'التبديل بين السمات الفاتحة والداكنة' : 'Switch between light and dark themes',
    language: settings.language === 'ar' ? 'اللغة' : 'Language',
    interfaceLanguage: settings.language === 'ar' ? 'لغة الواجهة' : 'Interface language',
    autoBackup: settings.language === 'ar' ? 'النسخ الاحتياطي التلقائي' : 'Auto Backup',
    autoBackupDesc: settings.language === 'ar' ? 'نسخ احتياطي تلقائي للبيانات أسبوعياً' : 'Automatically backup data weekly',
    importData: settings.language === 'ar' ? 'استيراد البيانات' : 'Import Data',
    importDataDesc: settings.language === 'ar' ? 'استيراد بياناتك من تنسيقات مختلفة' : 'Import your data from different formats',
    importExcel: settings.language === 'ar' ? 'استيراد Excel' : 'Import Excel',
    importPDF: settings.language === 'ar' ? 'استيراد PDF' : 'Import PDF',
    exportOptions: settings.language === 'ar' ? 'خيارات التصدير' : 'Export Options',
    exportDataDesc: settings.language === 'ar' ? 'تصدير بياناتك بتنسيقات مختلفة' : 'Export your data in different formats',
    exportExcel: settings.language === 'ar' ? 'تصدير Excel' : 'Export Excel',
    exportPDF: settings.language === 'ar' ? 'تصدير PDF' : 'Export PDF',
    dangerZone: settings.language === 'ar' ? 'منطقة الخطر' : 'Danger Zone',
    deleteAllData: settings.language === 'ar' ? 'حذف جميع البيانات' : 'Delete All Data',
    deleteWarning: settings.language === 'ar' ? 'سيؤدي هذا الإجراء إلى حذف جميع البيانات من التطبيق نهائياً، بما في ذلك المنتجات والمبيعات والمدينين والمصروفات والموردين. لا يمكن التراجع عن هذا الإجراء.' : 'This action will permanently delete all data from the application, including products, sales, debtors, expenses, and suppliers. This action cannot be undone.',
    areYouSure: settings.language === 'ar' ? 'هل أنت متأكد تماماً؟' : 'Are you absolutely sure?',
    deleteConfirmMessage: settings.language === 'ar' ? 'سيؤدي هذا الإجراء إلى حذف جميع بياناتك نهائياً من التطبيق وقاعدة البيانات. وهذا يشمل:' : 'This action will permanently delete all your data from both the application and the database. This includes:',
    allProducts: settings.language === 'ar' ? 'جميع المنتجات والمخزون' : 'All products and inventory',
    allSales: settings.language === 'ar' ? 'جميع سجلات المبيعات' : 'All sales records',
    allDebtors: settings.language === 'ar' ? 'جميع سجلات المدينين' : 'All debtor records',
    allExpenses: settings.language === 'ar' ? 'جميع سجلات المصروفات' : 'All expense records',
    allSuppliers: settings.language === 'ar' ? 'جميع سجلات الموردين' : 'All supplier records',
    cannotUndo: settings.language === 'ar' ? 'لا يمكن التراجع عن هذا الإجراء. سيتم إعادة تشغيل التطبيق تلقائياً.' : 'This action cannot be undone. The application will restart automatically.',
    cancel: settings.language === 'ar' ? 'إلغاء' : 'Cancel',
    saveChanges: settings.language === 'ar' ? 'حفظ التغييرات' : 'Save Changes',
    settingsSaved: settings.language === 'ar' ? 'تم الحفظ' : 'Settings Saved',
    settingsSavedDesc: settings.language === 'ar' ? 'تم حفظ الإعدادات بنجاح!' : 'Settings saved successfully!',
    ok: settings.language === 'ar' ? 'موافق' : 'OK',
  };

  // Function to filter data based on date range
  const filterDataByDate = (data: any[], dateField: string) => {
    try {
      if (!data || !Array.isArray(data)) return [];
      if (!dateField) return data;

      const now = new Date();
      let startDate = new Date(0); // Beginning of time
      
      switch (exportDateRange) {
        case 'last7days':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'lastMonth':
          startDate = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
          break;
        case 'lastYear':
          startDate = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
          break;
        case 'custom':
          if (customStartDate && customEndDate) {
            startDate = new Date(customStartDate);
            const endDate = new Date(customEndDate);
            return data.filter(item => {
              if (!item || !item[dateField]) return false;
              const itemDate = new Date(item[dateField]);
              return itemDate >= startDate && itemDate <= endDate;
            });
          }
          return data;
        default: // 'all'
          return data;
      }

      return data.filter(item => {
        if (!item || !item[dateField]) return false;
        const itemDate = new Date(item[dateField]);
        return itemDate >= startDate;
      });
    } catch (error) {
      console.error('Error filtering data:', error);
      return data;
    }
  };

  const handleSave = () => {
    setSettings(formData);
    showAlertDialog(texts.settingsSaved, texts.settingsSavedDesc);
  };

  const showAlertDialog = (title: string, message: string, type: 'success' | 'error' = 'success') => {
    setAlertTitle(settings.language === 'ar' ? (type === 'error' ? 'خطأ' : 'نجاح') : title);
    setAlertMessage(settings.language === 'ar' ? message : message);
    setAlertType(type);
    setShowAlert(true);
  };

  const alertTexts = {
    error: settings.language === 'ar' ? 'خطأ' : 'Error',
    success: settings.language === 'ar' ? 'نجاح' : 'Success',
    ok: settings.language === 'ar' ? 'موافق' : 'OK',
    saveSuccess: settings.language === 'ar' ? 'تم حفظ الإعدادات بنجاح' : 'Settings saved successfully',
    saveFailed: settings.language === 'ar' ? 'فشل حفظ الإعدادات' : 'Failed to save settings',
    backupSuccess: settings.language === 'ar' ? 'تم إنشاء النسخة الاحتياطية بنجاح' : 'Backup created successfully',
    backupFailed: settings.language === 'ar' ? 'فشل إنشاء النسخة الاحتياطية' : 'Failed to create backup',
    restoreSuccess: settings.language === 'ar' ? 'تم استعادة النسخة الاحتياطية بنجاح' : 'Backup restored successfully',
    restoreFailed: settings.language === 'ar' ? 'فشل استعادة النسخة الاحتياطية' : 'Failed to restore backup',
  };

  const exportToExcel = () => {
    try {
      console.log('Starting Excel export...');

      // Filter data based on date range
      const filteredSales = filterDataByDate(sales, 'date');
      const filteredExpenses = filterDataByDate(expenses, 'date');
      const filteredSupplierInvoices = filterDataByDate(invoices, 'invoiceDate');

      // Create workbook
      const wb = XLSX.utils.book_new();

      // Helper function to safely convert data for Excel
      const sanitizeForExcel = (value: any): string | number => {
        if (value === null || value === undefined) return '';
        if (typeof value === 'string') {
          // Truncate strings that are too long
          return value.substring(0, 32000);
        }
        if (typeof value === 'number') return value;
        return String(value);
      };

      // Helper function to create worksheet with chunked data
      const createWorksheet = (data: any[], headers: string[]) => {
        // Prepare the data with headers
        const wsData = [
          headers,
          ...data.map(item => headers.map(header => sanitizeForExcel(item[header])))
        ];
        return XLSX.utils.aoa_to_sheet(wsData);
      };

      // Products Sheet
      try {
        const productHeaders = ['name', 'barcode', 'category', 'quantity', 'saleType', 'purchasePrice', 'sellingPrice', 'description'];
        const productWS = createWorksheet(products, productHeaders);
        XLSX.utils.book_append_sheet(wb, productWS, "Products");
      } catch (error) {
        console.error('Error creating products sheet:', error);
      }

      // Sales Sheet
      try {
        // Create main sales sheet
        const salesHeaders = [
          'Date', 'Customer', 'Type', 'Total', 'Paid Amount', 'Remaining',
          'Profit', 'Is Refund', 'Is Replacement'
        ];
        
        const processedSales = filteredSales.map(sale => ({
          'Date': new Date(sale.date).toLocaleDateString(),
          'Customer': sale.debtorName || '-',
          'Type': sale.isCredit ? 'Credit' : 'Cash',
          'Total': sale.total || 0,
          'Paid Amount': sale.paidAmount || 0,
          'Remaining': sale.remainingAmount || 0,
          'Profit': sale.profit || 0,
          'Is Refund': sale.isRefund ? 'Yes' : 'No',
          'Is Replacement': sale.isReplacement ? 'Yes' : 'No'
        }));
        
        const salesWS = createWorksheet(processedSales, salesHeaders);
      XLSX.utils.book_append_sheet(wb, salesWS, "Sales");

        // Create detailed sales items sheet
        const itemsHeaders = [
          'Sale Date', 'Product Name', 'Quantity', 'Unit Price',
          'Total Price', 'Purchase Price', 'Profit'
        ];

        const allSaleItems = filteredSales.flatMap(sale => 
          (sale.items || []).map(item => ({
            'Sale Date': new Date(sale.date).toLocaleDateString(),
            'Product Name': item.productName || '',
            'Quantity': formatSaleItemQuantity(item),
            'Unit Price': item.price || 0,
            'Total Price': getSaleItemRevenue(item),
            'Purchase Price': item.purchasePrice || 0,
            'Profit': item.profit || 0
          }))
        );

        const itemsWS = createWorksheet(allSaleItems, itemsHeaders);
        XLSX.utils.book_append_sheet(wb, itemsWS, "Sales Items");
      } catch (error) {
        console.error('Error creating sales sheets:', error);
      }

      // Debtors Sheet
      try {
        // Main debtors sheet
        const debtorHeaders = ['Name', 'Total Debt', 'Number of Sales'];
        const processedDebtors = debtors.map(debtor => ({
          'Name': debtor.name,
          'Total Debt': debtor.totalDebt || 0,
          'Number of Sales': (debtor.sales || []).length
        }));
        const debtorsWS = createWorksheet(processedDebtors, debtorHeaders);
      XLSX.utils.book_append_sheet(wb, debtorsWS, "Debtors");

        // Detailed debtor sales sheet
        const debtorSalesHeaders = [
          'Debtor Name', 'Sale Date', 'Total Amount', 'Paid Amount',
          'Remaining Amount', 'Items'
        ];

        const allDebtorSales = debtors.flatMap(debtor => 
          (debtor.sales || []).map(sale => ({
            'Debtor Name': debtor.name,
            'Sale Date': new Date(sale.date).toLocaleDateString(),
            'Total Amount': sale.total || 0,
            'Paid Amount': sale.paidAmount || 0,
            'Remaining Amount': sale.remainingAmount || 0,
            'Items': (sale.items || [])
              .map(item => `${item.productName} (${formatSaleItemQuantity(item)} x $${item.price})`)
              .join(', ')
          }))
        );

        const debtorSalesWS = createWorksheet(allDebtorSales, debtorSalesHeaders);
        XLSX.utils.book_append_sheet(wb, debtorSalesWS, "Debtor Sales");
      } catch (error) {
        console.error('Error creating debtors sheets:', error);
      }

      // Profits Sheet
      try {
        // Calculate profits by date
        const profitsByDate = filteredSales.reduce((acc, sale) => {
          const date = formatDate(new Date(sale.date));
          if (!acc[date]) {
            acc[date] = {
              date,
              salesCount: 0,
              totalRevenue: 0,
              totalCost: 0,
              grossProfit: 0,
              expenses: 0,
              netProfit: 0
            };
          }

          acc[date].salesCount++;
          acc[date].totalRevenue += sale.total || 0;
          acc[date].grossProfit += sale.profit || 0;

          // Add expenses for this date
          const dateExpenses = filteredExpenses
            .filter(exp => formatDate(new Date(exp.date)) === date)
            .reduce((sum, exp) => sum + (exp.amount || 0), 0);
          
          acc[date].expenses = dateExpenses;
          acc[date].netProfit = acc[date].grossProfit - dateExpenses;

          return acc;
        }, {} as Record<string, any>);

        // Convert to array and sort by date
        const profitsData = Object.values(profitsByDate).sort((a, b) => 
          new Date(a.date).getTime() - new Date(b.date).getTime()
        );

        // Add totals row
        const totals = profitsData.reduce((acc, day) => ({
          date: 'TOTALS',
          salesCount: acc.salesCount + day.salesCount,
          totalRevenue: acc.totalRevenue + day.totalRevenue,
          totalCost: acc.totalCost + day.totalCost,
          grossProfit: acc.grossProfit + day.grossProfit,
          expenses: acc.expenses + day.expenses,
          netProfit: acc.netProfit + day.netProfit
        }), {
          date: '',
          salesCount: 0,
          totalRevenue: 0,
          totalCost: 0,
          grossProfit: 0,
          expenses: 0,
          netProfit: 0
        });

        profitsData.push(totals);

        // Create profits worksheet
        const profitsHeaders = [
          'Date',
          'Number of Sales',
          'Total Revenue',
          'Gross Profit',
          'Expenses',
          'Net Profit'
        ];

        const processedProfits = profitsData.map(day => ({
          'Date': day.date,
          'Number of Sales': day.salesCount,
          'Total Revenue': day.totalRevenue,
          'Gross Profit': day.grossProfit,
          'Expenses': day.expenses,
          'Net Profit': day.netProfit
        }));

        const profitsWS = createWorksheet(processedProfits, profitsHeaders);
        
        // Format numbers as currency
        const currencyFormat = '#,##0.00';
        const range = XLSX.utils.decode_range(profitsWS['!ref'] || 'A1:F1');
        for (let R = range.s.r + 1; R <= range.e.r; ++R) {
          for (let C = 2; C <= 5; ++C) {
            const cell = XLSX.utils.encode_cell({r: R, c: C});
            if (profitsWS[cell]) {
              profitsWS[cell].z = currencyFormat;
            }
          }
        }

        XLSX.utils.book_append_sheet(wb, profitsWS, "Profits");

        // Add monthly summary
        const monthlyProfits = profitsData.reduce((acc, day) => {
          if (day.date === 'TOTALS') return acc;
          const date = new Date(day.date);
          const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          
          if (!acc[monthKey]) {
            acc[monthKey] = {
              month: date.toLocaleString('default', { month: 'long', year: 'numeric' }),
              salesCount: 0,
              totalRevenue: 0,
              grossProfit: 0,
              expenses: 0,
              netProfit: 0
            };
          }

          acc[monthKey].salesCount += day.salesCount;
          acc[monthKey].totalRevenue += day.totalRevenue;
          acc[monthKey].grossProfit += day.grossProfit;
          acc[monthKey].expenses += day.expenses;
          acc[monthKey].netProfit += day.netProfit;

          return acc;
        }, {} as Record<string, any>);

        const monthlyData = Object.values(monthlyProfits);
        const monthlyHeaders = [
          'Month',
          'Number of Sales',
          'Total Revenue',
          'Gross Profit',
          'Expenses',
          'Net Profit'
        ];

        const monthlyWS = createWorksheet(monthlyData, monthlyHeaders);
        
        // Format numbers as currency in monthly summary
        const monthlyRange = XLSX.utils.decode_range(monthlyWS['!ref'] || 'A1:F1');
        for (let R = monthlyRange.s.r + 1; R <= monthlyRange.e.r; ++R) {
          for (let C = 2; C <= 5; ++C) {
            const cell = XLSX.utils.encode_cell({r: R, c: C});
            if (monthlyWS[cell]) {
              monthlyWS[cell].z = currencyFormat;
            }
          }
        }

        XLSX.utils.book_append_sheet(wb, monthlyWS, "Monthly Summary");
      } catch (error) {
        console.error('Error creating profits sheets:', error);
      }

      // Expenses Sheet
      try {
        const expenseHeaders = ['date', 'amount', 'category', 'description'];
        const expensesWS = createWorksheet(filteredExpenses, expenseHeaders);
        XLSX.utils.book_append_sheet(wb, expensesWS, "Expenses");
      } catch (error) {
        console.error('Error creating expenses sheet:', error);
      }

      // Suppliers Sheet
      try {
        const supplierHeaders = ['name', 'phone', 'address', 'totalPurchases', 'outstandingBalance'];
        const suppliersWS = createWorksheet(suppliers, supplierHeaders);
        XLSX.utils.book_append_sheet(wb, suppliersWS, "Suppliers");
      } catch (error) {
        console.error('Error creating suppliers sheet:', error);
      }

      // Supplier Invoices Sheet
      try {
        const invoiceHeaders = [
          'invoiceNumber', 'invoiceDate', 'supplierName', 'totalAmount',
          'paidAmount', 'remainingBalance', 'items'
        ];
        
        const processedInvoices = filteredSupplierInvoices.map(invoice => ({
          ...invoice,
          items: JSON.stringify(invoice.items || [])
        }));
        
        const invoicesWS = createWorksheet(processedInvoices, invoiceHeaders);
        XLSX.utils.book_append_sheet(wb, invoicesWS, "Supplier Invoices");
      } catch (error) {
        console.error('Error creating supplier invoices sheet:', error);
      }

      // Add summary sheet
      try {
        const summaryData = [
          ['Metric', 'Value'],
          ['Total Products', products.length],
          ['Total Sales', filteredSales.length],
          ['Total Revenue', filteredSales.reduce((sum, sale) => sum + (sale.total || 0), 0)],
          ['Total Expenses', filteredExpenses.reduce((sum, expense) => sum + (expense.amount || 0), 0)],
          ['Total Suppliers', suppliers.length],
          ['Total Debtors', debtors.length],
          ['Total Outstanding Debt', debtors.reduce((sum, debtor) => sum + (debtor.totalDebt || 0), 0)],
          ['Report Generated', formatDate(new Date())]
        ];
        
        const summaryWS = XLSX.utils.aoa_to_sheet(summaryData);
        XLSX.utils.book_append_sheet(wb, summaryWS, "Summary");
      } catch (error) {
        console.error('Error creating summary sheet:', error);
      }

      // Save the file with date range in filename
      const dateRangeText = exportDateRange === 'custom' 
        ? `${customStartDate}-to-${customEndDate}`
        : exportDateRange;
      
      const fileName = `${EXPORT_FILE_PREFIX}-export-${dateRangeText}-${new Date().toISOString().split('T')[0]}.xlsx`;
      
      // Use try-catch for the actual file writing
      try {
        XLSX.writeFile(wb, fileName);
        console.log('Excel export completed successfully');
      showAlertDialog(texts.exportExcel, texts.exportDataDesc);
      } catch (error) {
        console.error('Error saving Excel file:', error);
        throw new Error('Failed to save Excel file');
      }

    } catch (error) {
      console.error('Export error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      showAlertDialog(texts.exportExcel, `Failed to export data: ${errorMessage}. Please try again.`, 'error');
    }
  };

  // Define table configuration
  const getTableConfig = (isArabic: boolean): UserOptions => ({
    theme: 'plain',
    styles: {
      fontSize: 10,
      halign: isArabic ? 'right' : 'left' as const,
      cellPadding: 3,
      font: isArabic ? 'Amiri' : 'helvetica'
    },
    headStyles: {
      fillColor: [59, 130, 246],
      textColor: 255,
      font: isArabic ? 'Amiri' : 'helvetica',
      halign: isArabic ? 'right' : 'left' as const
    },
    bodyStyles: {
      font: isArabic ? 'Amiri' : 'helvetica',
      halign: isArabic ? 'right' : 'left' as const
    },
    columnStyles: {
      0: { halign: isArabic ? 'right' : 'left' as const },
      1: { halign: 'center' as const },
      2: { halign: 'center' as const }
    },
    margin: isArabic ? { right: 20 } : { left: 20 },
    didParseCell: function(data: any) {
      // Right align all cells for Arabic
      if (isArabic) {
        data.cell.styles.halign = 'right';
    }
      
      // Handle numbers and currency
      if (typeof data.cell.raw === 'string' && data.cell.raw.startsWith('$')) {
        if (isArabic) {
          data.cell.text = formatRTLText(data.cell.raw);
        } else {
          data.cell.text = data.cell.raw;
        }
      }
    }
  });

  const exportToPDF = () => {
    try {
      console.log('Starting PDF export...');

      // Create PDF document with Arabic support
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        putOnlyUsedFonts: true,
        compress: true,
        hotfixes: ['px_scaling']
      });

      const isArabic = formData.language === 'ar';

      // Configure Arabic text handling
      if (isArabic) {
        console.log('Configuring Arabic text handling...');
        const configured = configureArabicFont(doc);
        if (!configured) {
          throw new Error('Failed to configure Arabic text handling');
        }
      }

      // Get table configuration
      const tableConfig = getTableConfig(isArabic);

      // Add title and date
      doc.setFontSize(20);
      const reportTitle = isArabic
        ? formatRTLText(`تقرير شامل - ${STORE_NAME}`)
        : `${STORE_NAME} - Comprehensive Report`;
      doc.text(reportTitle, isArabic ? doc.internal.pageSize.width - 20 : 20, 20, {
        align: isArabic ? 'right' : 'left'
      });

      doc.setFontSize(11);
      const storePhoneLine = isArabic
        ? formatRTLText(`الهاتف: ${STORE_PHONE}`)
        : `Phone: ${STORE_PHONE}`;
      doc.text(storePhoneLine, isArabic ? doc.internal.pageSize.width - 20 : 20, 27, {
        align: isArabic ? 'right' : 'left'
      });
      
      doc.setFontSize(12);
      const reportDate = isArabic 
        ? formatRTLText(`تم الإنشاء في: ${formatDate(new Date())}`)
        : `Generated on: ${formatDate(new Date())}`;
      doc.text(reportDate, isArabic ? doc.internal.pageSize.width - 20 : 20, 34, {
        align: isArabic ? 'right' : 'left'
      });

      // Filter data based on date range
      const filteredSales = filterDataByDate(sales, 'date');
      const filteredExpenses = filterDataByDate(expenses, 'date');
      const filteredSupplierInvoices = filterDataByDate(invoices, 'invoiceDate');

      // Summary Section
      try {
        console.log('Adding summary section...');
        
        // Calculate total revenue properly handling refunds and replacements
        const totalRevenue = filteredSales.reduce((sum, sale) => {
          if (!Array.isArray(sale.items)) return sum;

          if (sale.isRefund) {
            // For refunds, subtract the total
            return sum - Math.abs(sale.total || 0);
          }

          if (sale.isReplacement) {
            // For replacements, only add the price difference if positive
            return sum + (sale.total || 0);
          }

          // For regular sales, add the total
          return sum + (sale.total || 0);
        }, 0);

        // Calculate product profit properly handling refunds and returns
        const productProfit = filteredSales.reduce((sum, sale) => {
          if (!Array.isArray(sale.items)) return sum;

          // Sum up profits from all items in the sale
          const saleProfit = sale.items.reduce((itemSum, item) => {
            // For refunds and returns, the profit is already negative, so we add it (which effectively subtracts it)
            // For regular sales, we add the positive profit
            return itemSum + (item.profit || 0);
          }, 0);

          return sum + saleProfit;
        }, 0);

        // Calculate total expenses
        const totalExpenses = filteredExpenses ? filteredExpenses.reduce((sum, expense) => sum + (expense?.amount || 0), 0) : 0;

        // Calculate net profit (product profit minus expenses)
        const netProfit = productProfit - totalExpenses;

      doc.setFontSize(16);
        const summaryTitle = isArabic ? formatRTLText('ملخص الأعمال') : 'Business Summary';
        doc.text(summaryTitle, isArabic ? doc.internal.pageSize.width - 20 : 20, 44, {
        align: isArabic ? 'right' : 'left'
      });

        const summaryHeaders = isArabic
          ? [[formatRTLText('القيمة'), formatRTLText('المؤشر')]]
          : [['Indicator', 'Value']];

        const summaryData = isArabic
          ? [
              [`$${totalRevenue.toFixed(2)}`, formatRTLText('إجمالي المبيعات')],
              [`$${productProfit.toFixed(2)}`, formatRTLText('ربح المنتجات')],
              [`$${totalExpenses.toFixed(2)}`, formatRTLText('إجمالي المصروفات')],
              [`$${netProfit.toFixed(2)}`, formatRTLText('صافي الربح')]
            ]
          : [
              ['Total Revenue', `$${totalRevenue.toFixed(2)}`],
              ['Product Profit', `$${productProfit.toFixed(2)}`],
              ['Total Expenses', `$${totalExpenses.toFixed(2)}`],
              ['Net Profit', `$${netProfit.toFixed(2)}`]
            ];

        // Apply table configuration
        autoTable(doc, {
          ...tableConfig,
          startY: 45,
          head: summaryHeaders,
          body: summaryData
        });
      } catch (error) {
        console.error('Error in summary section:', error);
      }

      // Products Section
      try {
        console.log('Adding products section...');
      doc.addPage();
        doc.setFontSize(16);
        const productsTitle = isArabic ? formatRTLText('المنتجات') : 'Products';
        doc.text(productsTitle, isArabic ? doc.internal.pageSize.width - 20 : 20, 20, {
          align: isArabic ? 'right' : 'left'
      });

        const productsHeaders = isArabic
          ? [[
              formatRTLText('الربح'),
              formatRTLText('سعر البيع'),
              formatRTLText('سعر الشراء'),
            formatRTLText('الكمية'),
            formatRTLText('الفئة'),
              formatRTLText('الباركود'),
            formatRTLText('الاسم')
          ]]
          : [['Name', 'Barcode', 'Category', 'Quantity', 'Purchase Price', 'Selling Price', 'Profit']];

        const productsData = products.map(p => {
          const profit = (p?.sellingPrice || 0) - (p?.purchasePrice || 0);
          return isArabic
          ? [
                `$${profit.toFixed(2)}`,
                `$${(p?.sellingPrice || 0).toFixed(2)}`,
                `$${(p?.purchasePrice || 0).toFixed(2)}`,
                isWeightProduct(p) ? formatWeightStock(p.quantity) : (p?.quantity || 0).toString(),
                formatRTLText(p?.category || ''),
                p?.barcode || '-',
                formatRTLText(p?.name || '')
            ]
          : [
                p?.name || '',
                p?.barcode || '-',
                p?.category || '',
                isWeightProduct(p) ? formatWeightStock(p.quantity) : (p?.quantity || 0),
                `$${(p?.purchasePrice || 0).toFixed(2)}`,
                `$${(p?.sellingPrice || 0).toFixed(2)}`,
                `$${profit.toFixed(2)}`
              ];
        });

        autoTable(doc, {
          ...tableConfig,
          startY: 25,
          head: productsHeaders,
          body: productsData
        });
      } catch (error) {
        console.error('Error in products section:', error);
      }

      // Sales Section
      try {
        console.log('Adding sales section...');
      doc.addPage();
      doc.setFontSize(16);
      const salesTitle = isArabic ? formatRTLText('المبيعات') : 'Sales';
      doc.text(salesTitle, isArabic ? doc.internal.pageSize.width - 20 : 20, 20, {
        align: isArabic ? 'right' : 'left'
      });

      const salesHeaders = isArabic
        ? [[
              formatRTLText('الربح'),
              formatRTLText('المتبقي'),
              formatRTLText('المدفوع'),
              formatRTLText('الإجمالي'),
            formatRTLText('النوع'),
              formatRTLText('العميل'),
            formatRTLText('التاريخ')
          ]]
          : [['Date', 'Customer', 'Type', 'Total', 'Paid', 'Remaining', 'Profit']];

        const salesData = filteredSales.map(s => isArabic
          ? [
              `$${(s.profit || 0).toFixed(2)}`,
              `$${(s.remainingAmount || 0).toFixed(2)}`,
              `$${(s.paidAmount || 0).toFixed(2)}`,
              `$${s.total.toFixed(2)}`,
              formatRTLText(s.isCredit ? 'آجل' : 'نقدي'),
              formatRTLText(s.debtorName || '-'),
              formatRTLText(formatDate(new Date(s.date)))
            ]
          : [
              formatDate(new Date(s.date)),
              s.debtorName || '-',
              s.isCredit ? 'Credit' : 'Cash',
              `$${s.total.toFixed(2)}`,
              `$${(s.paidAmount || 0).toFixed(2)}`,
              `$${(s.remainingAmount || 0).toFixed(2)}`,
              `$${(s.profit || 0).toFixed(2)}`
            ]
        );

        autoTable(doc, {
          ...tableConfig,
          startY: 25,
          head: salesHeaders,
          body: salesData
        });
      } catch (error) {
        console.error('Error in sales section:', error);
      }

      // Suppliers and Invoices Section
      try {
        console.log('Adding suppliers section...');
      doc.addPage();
        doc.setFontSize(16);
        const suppliersTitle = isArabic ? formatRTLText('الموردين والفواتير') : 'Suppliers & Invoices';
        doc.text(suppliersTitle, isArabic ? doc.internal.pageSize.width - 20 : 20, 20, {
          align: isArabic ? 'right' : 'left'
        });

        const suppliersHeaders = isArabic
          ? [[
              formatRTLText('الرصيد المستحق'),
              formatRTLText('إجمالي المشتريات'),
              formatRTLText('العنوان'),
              formatRTLText('الهاتف'),
              formatRTLText('الاسم')
            ]]
          : [['Name', 'Phone', 'Address', 'Total Purchases', 'Outstanding Balance']];

        const suppliersData = suppliers.map(s => isArabic
          ? [
              `$${s.outstandingBalance.toFixed(2)}`,
              `$${s.totalPurchases.toFixed(2)}`,
              formatRTLText(s.address || '-'),
              s.phone || '-',
              formatRTLText(s.name)
            ]
          : [
              s.name,
              s.phone || '-',
              s.address || '-',
              `$${s.totalPurchases.toFixed(2)}`,
              `$${s.outstandingBalance.toFixed(2)}`
            ]
        );

        autoTable(doc, {
          ...tableConfig,
          startY: 25,
          head: suppliersHeaders,
          body: suppliersData
        });
      } catch (error) {
        console.error('Error in suppliers section:', error);
      }

      // Supplier Invoices
      if (filteredSupplierInvoices && filteredSupplierInvoices.length > 0) {
        try {
          console.log('Adding invoices section...');
          const invoicesHeaders = isArabic
            ? [[
                formatRTLText('المتبقي'),
                formatRTLText('المدفوع'),
                formatRTLText('الإجمالي'),
                formatRTLText('التاريخ'),
                formatRTLText('رقم الفاتورة'),
                formatRTLText('المورد')
              ]]
            : [['Supplier', 'Invoice #', 'Date', 'Total', 'Paid', 'Remaining']];

          const invoicesData = filteredSupplierInvoices.map(i => isArabic
            ? [
                `$${(i.remainingBalance || 0).toFixed(2)}`,
                `$${(i.paidAmount || 0).toFixed(2)}`,
                `$${(i.totalAmount || 0).toFixed(2)}`,
                formatRTLText(formatDate(new Date(i.invoiceDate))),
                i.invoiceNumber || '',
                formatRTLText(i.supplierName || '')
              ]
            : [
                i.supplierName || '',
                i.invoiceNumber || '',
                formatDate(new Date(i.invoiceDate)),
                `$${(i.totalAmount || 0).toFixed(2)}`,
                `$${(i.paidAmount || 0).toFixed(2)}`,
                `$${(i.remainingBalance || 0).toFixed(2)}`
              ]
          );

          autoTable(doc, {
            ...tableConfig,
            startY: doc.lastAutoTable ? (doc.lastAutoTable.finalY + 10) : 25,
            head: invoicesHeaders,
            body: invoicesData
          });
        } catch (error) {
          console.error('Error in invoices section:', error);
        }
      }

      // Debtors Section
      try {
        console.log('Adding debtors section...');
        doc.addPage();
      doc.setFontSize(16);
        const debtorsTitle = isArabic ? formatRTLText('العملاء المدينون') : 'Debtors';
      doc.text(debtorsTitle, isArabic ? doc.internal.pageSize.width - 20 : 20, 20, {
        align: isArabic ? 'right' : 'left'
      });

      const debtorsHeaders = isArabic
        ? [[
            formatRTLText('عدد المبيعات'),
            formatRTLText('إجمالي الدين'),
            formatRTLText('الاسم')
          ]]
        : [['Name', 'Total Debt', 'Number of Sales']];

        const debtorsData = debtors.map(d => isArabic
          ? [
              d.sales?.length.toString() || '0',
              `$${d.totalDebt.toFixed(2)}`,
              formatRTLText(d.name)
            ]
          : [
              d.name,
              `$${d.totalDebt.toFixed(2)}`,
              d.sales?.length || 0
            ]
        );

        autoTable(doc, {
          ...tableConfig,
          startY: 25,
          head: debtorsHeaders,
          body: debtorsData
        });
      } catch (error) {
        console.error('Error in debtors section:', error);
      }

      // Expenses Section
      try {
        console.log('Adding expenses section...');
        doc.addPage();
        doc.setFontSize(16);
        const expensesTitle = isArabic ? formatRTLText('المصروفات') : 'Expenses';
        doc.text(expensesTitle, isArabic ? doc.internal.pageSize.width - 20 : 20, 20, {
          align: isArabic ? 'right' : 'left'
        });

        const expensesHeaders = isArabic
          ? [[
              formatRTLText('المبلغ'),
              formatRTLText('التاريخ'),
              formatRTLText('الوصف'),
              formatRTLText('الفئة')
            ]]
          : [['Amount', 'Date', 'Description', 'Category']];

        const expensesData = filteredExpenses.map(e => isArabic
          ? [
              `$${e.amount.toFixed(2)}`,
              formatRTLText(formatDate(new Date(e.date))),
              formatRTLText(e.description || ''),
              formatRTLText(e.category || '')
            ]
          : [
              `$${e.amount.toFixed(2)}`,
              formatDate(new Date(e.date)),
              e.description || '',
              e.category || ''
            ]
        );

        autoTable(doc, {
          ...tableConfig,
          startY: 25,
          head: expensesHeaders,
          body: expensesData
        });
      } catch (error) {
        console.error('Error in expenses section:', error);
      }

      // Update file name to include date range
      const dateRangeText = exportDateRange === 'custom' 
        ? `${customStartDate}-to-${customEndDate}`
        : exportDateRange;
      
      const fileName = isArabic
        ? `تقرير-المتجر-${dateRangeText}-${new Date().toISOString().split('T')[0]}.pdf`
        : `${EXPORT_FILE_PREFIX}-report-${dateRangeText}-${new Date().toISOString().split('T')[0]}.pdf`;
      
      doc.save(fileName);
      console.log('PDF saved successfully');

      showAlertDialog(texts.exportPDF, texts.exportDataDesc);
    } catch (error: unknown) {
      console.error('Export error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      showAlertDialog(texts.exportPDF, `Failed to export data: ${errorMessage}. Please try again.`, 'error');
    }
  };

  const importFromExcel = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });

        // Read products sheet
        const productsSheet = workbook.Sheets[workbook.SheetNames[0]];
        if (productsSheet) {
          const productsData = XLSX.utils.sheet_to_json(productsSheet);
          
          const formattedProducts = productsData.map((p: any) => {
            // Helper function to find the actual field name from possible variations
            const findField = (possibleNames: string[]) => {
              const key = Object.keys(p).find(k => 
                possibleNames.map(n => n.toLowerCase()).includes(k.toLowerCase())
              );
              return key ? p[key] : null;
            };

            // Map all possible field names
            const name = findField(['Product', 'product', 'Product Name', 'product name', 'ProductName', 'name', 'Name']) || '';
            const barcode = findField(['Barcode', 'barcode', 'Code', 'code', 'SKU', 'sku']) || '';
            const category = findField(['Category', 'category', 'Type', 'type', 'ProductType', 'product type']) || 'Other';
            const saleTypeField = findField(['Sale Type', 'sale type', 'saleType', 'SaleType', 'Sale Method']);
            const saleType = saleTypeField?.toString().toLowerCase().includes('weight') ? 'weight' : 'unit';
            const quantity = findField(['Stock', 'stock', 'Quantity', 'quantity', 'Qty', 'qty', 'Amount', 'amount']);
            const purchasePrice = findField(['Purchase Price', 'purchase price', 'Cost', 'cost', 'Buying Price', 'buying price', 'PurchasePrice']);
            const sellingPrice = findField(['Selling Price', 'selling price', 'Price', 'price', 'Retail Price', 'retail price', 'SellingPrice']);
            const description = findField(['Description', 'description', 'Details', 'details', 'Notes', 'notes']) || '';
            const expiryDate = findField(['Expiry Date', 'expiry date', 'Expiration', 'expiration', 'ExpiryDate']) || '';

            // Validate required fields
            if (!name) {
              throw new Error('Product name is required');
            }

            // Format the data
            return {
              id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
              name: name.toString().trim(),
              barcode: barcode.toString().trim(),
              description: description.toString().trim(),
              category: category.toString().trim(),
              purchasePrice: parseFloat(purchasePrice) || 0,
              sellingPrice: parseFloat(sellingPrice) || 0,
              quantity: saleType === 'weight'
                ? parseStockInput('weight', String(quantity ?? '0'))
                : parseInt(String(quantity)) || 0,
              saleType,
              expiryDate: expiryDate ? new Date(expiryDate).toISOString().split('T')[0] : '',
              image: ''
            };
          });

          if (formattedProducts.length > 0) {
            // Show preview of mapped fields
            const previewMessage = `Found ${formattedProducts.length} products with the following fields:
            - Product Names: ${formattedProducts.map(p => p.name).slice(0, 3).join(', ')}...
            - Categories: ${Array.from(new Set(formattedProducts.map(p => p.category))).join(', ')}
            - Price Range: $${Math.min(...formattedProducts.map(p => p.sellingPrice))} - $${Math.max(...formattedProducts.map(p => p.sellingPrice))}
            
            Do you want to import these products?`;

            if (confirm(previewMessage)) {
              const existingProducts = JSON.parse(localStorage.getItem('products') || '[]');
              
              // Check for duplicates based on barcode
              const newProducts = formattedProducts.filter(newProduct => 
                !existingProducts.some((existingProduct: any) => 
                  existingProduct.barcode && 
                  newProduct.barcode && 
                  existingProduct.barcode === newProduct.barcode
                )
              );

              if (newProducts.length !== formattedProducts.length) {
                alert(`${formattedProducts.length - newProducts.length} duplicate products were skipped.`);
              }

              localStorage.setItem('products', JSON.stringify([...existingProducts, ...newProducts]));
              alert(`Successfully imported ${newProducts.length} new products! Please refresh the page.`);
              window.location.reload();
            }
          } else {
            alert('No valid products found in the Excel file. Please check the format and try again.');
          }
        }
      } catch (error) {
        console.error('Import error:', error);
        alert(`Error importing Excel file: ${error.message}`);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleImportPDF = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      showAlertDialog(texts.importPDF, texts.importDataDesc, 'error');
      return;
    }

    showAlertDialog(
      texts.importPDF, 
      'PDF import functionality will be implemented in a future update. Please use Excel format for now.',
      'error'
    );
  };

  const handleDeleteAllData = async () => {
    try {
      // Clear all local storage data
      setProducts([]);
      setSales([]);
      setDebtors([]);
      setExpenses([]);
      setSuppliers([]);
      
      // Clear scan history
      localStorage.removeItem('scanHistory');
      localStorage.removeItem('selectedProductForSale');
      localStorage.removeItem('offers');
      
      // Clear supplier related data
      localStorage.removeItem('suppliers');
      localStorage.removeItem('supplier-invoices');
      localStorage.removeItem('supplier-payments');
      
      // Clear sales related data
      localStorage.removeItem('sales');
      localStorage.removeItem('cart');
      localStorage.removeItem('lastSale');
      
      // Clear other data
      localStorage.removeItem('barcodes');
      localStorage.removeItem('invoices');
      localStorage.removeItem('payments');
      localStorage.removeItem('notes');
      localStorage.removeItem('returns');
      localStorage.removeItem('customers');
      localStorage.removeItem('stock_movements');
      localStorage.removeItem('products');
      localStorage.removeItem('debtors');
      localStorage.removeItem('expenses');
      
      // Clear database data
      await window.electron.database.clearDatabase();

      // Close the application window after a short delay
      setTimeout(() => {
        window.electron.ipcRenderer.send('close-app');
      }, 500);

    } catch (error) {
      console.error('Error deleting data:', error);
      showAlertDialog(texts.deleteAllData, 'Failed to delete all data. Please try again.', 'error');
    }
  };

  return (
    <div className="space-y-6" dir={settings.language === 'ar' ? 'rtl' : 'ltr'}>
            <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">Settings</h2>
        <div className="flex gap-2">
          <Select
            value={exportDateRange}
            onValueChange={setExportDateRange}
          >
            <SelectTrigger className="w-[180px] bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
              <SelectValue placeholder="Select date range" />
            </SelectTrigger>
            <SelectContent className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
              <SelectItem value="all" className="text-slate-800 dark:text-slate-200 focus:bg-slate-100 dark:focus:bg-slate-700">All Data</SelectItem>
              <SelectItem value="last7days" className="text-slate-800 dark:text-slate-200 focus:bg-slate-100 dark:focus:bg-slate-700">Last 7 Days</SelectItem>
              <SelectItem value="lastMonth" className="text-slate-800 dark:text-slate-200 focus:bg-slate-100 dark:focus:bg-slate-700">Last Month</SelectItem>
              <SelectItem value="lastYear" className="text-slate-800 dark:text-slate-200 focus:bg-slate-100 dark:focus:bg-slate-700">Last Year</SelectItem>
              <SelectItem value="custom" className="text-slate-800 dark:text-slate-200 focus:bg-slate-100 dark:focus:bg-slate-700">Custom Range</SelectItem>
            </SelectContent>
          </Select>

          {exportDateRange === 'custom' && (
            <div className="flex gap-2">
              <div className="relative">
                <Input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="w-[150px] bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-blue-500 dark:focus:ring-blue-400"
                />
                <Label className="absolute -top-2 left-2 px-1 text-xs font-medium bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  Start Date
                </Label>
              </div>
              <div className="relative">
                <Input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="w-[150px] bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-blue-500 dark:focus:ring-blue-400"
                />
                <Label className="absolute -top-2 left-2 px-1 text-xs font-medium bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  End Date
                </Label>
              </div>
            </div>
          )}

          <Button 
            onClick={exportToExcel} 
            variant="outline" 
            className="flex items-center gap-2 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <Download className="w-4 h-4" />
            {texts.exportExcel}
          </Button>
          <Button 
            onClick={exportToPDF} 
            variant="outline" 
            className="flex items-center gap-2 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <FileText className="w-4 h-4" />
            {texts.exportPDF}
          </Button>
            </div>
          </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* General Settings */}
        <SettingCard title={texts.general}>
          <div className="space-y-4">
            <div>
              <Label htmlFor="minStockThreshold" className="text-slate-700 dark:text-slate-200">
                {texts.lowStockThreshold}
              </Label>
              <Input
                id="minStockThreshold"
                type="number"
                value={formData.minStockThreshold}
                onChange={(e) => setFormData({ ...formData, minStockThreshold: parseInt(e.target.value) })}
                placeholder={texts.setMinStockLevel}
                className="dark:bg-slate-700/50 dark:border-slate-600 dark:text-slate-100"
              />
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {texts.stockAlertMessage}
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div className={`flex-1 ${settings.language === 'ar' ? 'ml-4' : 'mr-4'}`}>
                <Label className="text-slate-700 dark:text-slate-200">{texts.darkMode}</Label>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {texts.darkModeDesc}
                </p>
              </div>
              <Switch
                checked={darkMode}
                onCheckedChange={setDarkMode}
                className={settings.language === 'ar' ? 'flex-none' : ''}
              />
            </div>
          </div>
        </SettingCard>

        {/* Preferences */}
        <SettingCard title={texts.preferences}>
          <div className="space-y-4">
            <div>
              <Label htmlFor="language" className="text-slate-700 dark:text-slate-200">
                {texts.language}
              </Label>
              <select
                id="language"
                value={formData.language}
                onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                className="w-full rounded-md border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700/50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-slate-100"
                aria-label={texts.interfaceLanguage}
              >
                <option value="en">English</option>
                <option value="ar">العربية</option>
              </select>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {texts.interfaceLanguage}
              </p>
            </div>
          </div>
        </SettingCard>

        {/* Security */}
        <SettingCard title={texts.security}>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className={`flex-1 ${settings.language === 'ar' ? 'ml-4' : 'mr-4'}`}>
                <Label className="text-slate-700 dark:text-slate-200">{texts.autoBackup}</Label>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {texts.autoBackupDesc}
                </p>
              </div>
              <Switch
                checked={formData.autoBackup}
                onCheckedChange={(checked) => setFormData({ ...formData, autoBackup: checked })}
                className={settings.language === 'ar' ? 'flex-none' : ''}
              />
            </div>
          </div>
        </SettingCard>

        {/* Data Management */}
        <SettingCard title={texts.dataManagement}>
          <div className="space-y-6">
            <div>
              <Label className="text-slate-700 dark:text-slate-200 mb-2 block">{texts.importData}</Label>
              <div className="space-y-2">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {texts.importDataDesc}
                </p>
                <div className="flex gap-2">
                  <div>
                    <input
                      type="file"
                      accept=".xlsx,.xls"
                      onChange={importFromExcel}
                      className="hidden"
                      id="excel-import"
                    />
                    <Button
                      onClick={() => document.getElementById('excel-import')?.click()}
                      variant="outline"
                      className="flex-1"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      {texts.importExcel}
                    </Button>
                  </div>
                  <div>
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={handleImportPDF}
                      className="hidden"
                      id="pdf-import"
                    />
                    <Button
                      onClick={() => document.getElementById('pdf-import')?.click()}
                      variant="outline"
                      className="flex-1"
                    >
                      <FileText className="w-4 h-4 mr-2" />
                      {texts.importPDF}
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <Label className="text-slate-700 dark:text-slate-200 mb-2 block">{texts.exportOptions}</Label>
              <div className="space-y-2">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {texts.exportDataDesc}
                </p>
                <div className="flex gap-2">
                  <Button onClick={exportToExcel} variant="outline" className="flex-1">
                    <Download className="w-4 h-4 mr-2" />
                    {texts.exportExcel}
                  </Button>
                  <Button onClick={exportToPDF} variant="outline" className="flex-1">
                    <FileText className="w-4 h-4 mr-2" />
                    {texts.exportPDF}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </SettingCard>
      </div>

      {/* Delete Confirmation Dialog */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold text-red-600 dark:text-red-500">{texts.dangerZone}</h2>
        <SettingCard
          icon={<AlertTriangle className="w-8 h-8 text-red-600" />}
          title={texts.deleteAllData}
          description={texts.deleteWarning}
        >
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" className="w-full sm:w-auto">
                <Trash2 className="w-4 h-4 mr-2" />
                {texts.deleteAllData}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{texts.areYouSure}</AlertDialogTitle>
                <AlertDialogDescription>
                  {texts.deleteConfirmMessage}
                  <ul className="list-disc list-inside mt-2 space-y-1">
                    <li>{texts.allProducts}</li>
                    <li>{texts.allSales}</li>
                    <li>{texts.allDebtors}</li>
                    <li>{texts.allExpenses}</li>
                    <li>{texts.allSuppliers}</li>
                  </ul>
                  <p className="mt-2 font-semibold text-red-600">{texts.cannotUndo}</p>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{texts.cancel}</AlertDialogCancel>
                <AlertDialogAction 
                  onClick={handleDeleteAllData} 
                  className="bg-red-600 hover:bg-red-700"
                >
                  {texts.deleteAllData}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </SettingCard>
      </div>

      <div className="flex justify-end">
        <Button onClick={handleSave} className="bg-gradient-to-r from-blue-600 to-blue-700">
          <Save className="w-4 h-4 mr-2" />
          {texts.saveChanges}
        </Button>
      </div>

      {/* Alert Dialog */}
      <AlertDialog open={showAlert} onOpenChange={setShowAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{alertTitle}</AlertDialogTitle>
            <AlertDialogDescription className="whitespace-pre-line">{alertMessage}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction 
              onClick={() => setShowAlert(false)}
              className={cn(
                alertType === 'error' ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700',
                'text-white'
              )}
            >
              {alertTexts.ok}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

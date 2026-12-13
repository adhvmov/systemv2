import { useState, useEffect } from 'react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Sale, Product } from '@/types';
import { formatSaleItemQuantity, getSaleItemSoldAmount } from '@/lib/weightUtils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate } from '@/lib/utils';
import { getStoreHeaderHtml, STORE_NAME, STORE_PHONE } from '@/lib/storeConfig';
import { Printer, FileDown, RotateCcw } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface SaleItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
}

interface DailyReportSale {
  id: string;
  date: string;
  total: number;
  items: SaleItem[];
  customer?: string;
  paymentMethod: string;
  isReplacement: boolean;
}

interface DailyStats {
  totalSales: number;
  totalTransactions: number;
  averageTransactionValue: number;
  cashPayments: number;
  cardPayments: number;
  topSellingItems: { name: string; quantity: number }[];
}

interface DailySalesReportProps {
  language: 'en' | 'ar';
}

export const DailySalesReport = ({ language }: DailySalesReportProps) => {
  const [sales] = useLocalStorage<Sale[]>('sales', []);
  const [products] = useLocalStorage<Product[]>('products', []);
  const [dailyStats, setDailyStats] = useState<DailyStats>({
    totalSales: 0,
    totalTransactions: 0,
    averageTransactionValue: 0,
    cashPayments: 0,
    cardPayments: 0,
    topSellingItems: [],
  });
  const [isPrinting, setIsPrinting] = useState(false);
  const { toast } = useToast();
  const [timePeriod, setTimePeriod] = useState('today');

  const texts = {
    title: language === 'ar' ? 'تقرير المبيعات اليومي' : 'Daily Sales Report',
    date: language === 'ar' ? 'التاريخ' : 'Date',
    totalRevenue: language === 'ar' ? 'إجمالي الإيرادات' : 'Total Revenue',
    productProfit: language === 'ar' ? 'ربح المنتجات' : 'Product Profit',
    totalProfit: language === 'ar' ? 'إجمالي الربح' : 'Total Profit',
    totalExpenses: language === 'ar' ? 'إجمالي المصروفات' : 'Total Expenses',
    outstandingDebt: language === 'ar' ? 'الديون المستحقة' : 'Outstanding Debt',
    totalRefunds: language === 'ar' ? 'إجمالي المرتجعات' : 'Total Refunds',
    totalReturns: language === 'ar' ? 'إجمالي المستبدل' : 'Total Returns',
    salesCount: language === 'ar' ? 'عدد المبيعات' : 'Sales Count',
    refundCount: language === 'ar' ? 'عدد المرتجعات' : 'Refund Count',
    returnCount: language === 'ar' ? 'عدد المستبدل' : 'Return Count',
    print: language === 'ar' ? 'طباعة' : 'Print',
    export: language === 'ar' ? 'تصدير PDF' : 'Export PDF',
    reset: language === 'ar' ? 'تصفير التقرير' : 'Reset Report',
    saleDetails: language === 'ar' ? 'تفاصيل المبيعات' : 'Sale Details',
    time: language === 'ar' ? 'الوقت' : 'Time',
    customer: language === 'ar' ? 'العميل' : 'Customer',
    items: language === 'ar' ? 'المنتجات' : 'Items',
    total: language === 'ar' ? 'المجموع' : 'Total',
    profit: language === 'ar' ? 'الربح' : 'Profit',
    type: language === 'ar' ? 'النوع' : 'Type',
    cashCustomer: language === 'ar' ? 'عميل نقدي' : 'Cash Customer',
    cash: language === 'ar' ? 'نقدي' : 'Cash',
    credit: language === 'ar' ? 'آجل' : 'Credit',
    refund: language === 'ar' ? 'مرتجع' : 'Refund',
    return: language === 'ar' ? 'مستبدل' : 'Return',
  };

  useEffect(() => {
    calculateDailyStats();
  }, [sales]);

  const calculateDailyStats = () => {
    const today = new Date().toISOString().split('T')[0];
    const todaySales = sales.filter(sale => sale.date.startsWith(today));

    const stats: DailyStats = {
      totalSales: 0,
      totalTransactions: 0,
      averageTransactionValue: 0,
      cashPayments: 0,
      cardPayments: 0,
      topSellingItems: [],
    };

    todaySales.forEach(sale => {
      if (sale.isRefund) {
        stats.totalRefunds += sale.total;
        stats.refundCount++;
      } else if (sale.isReplacement) {
        stats.totalReturns += sale.total;
        stats.returnCount++;
      } else {
        stats.totalSales += sale.total;
        stats.totalTransactions++;
        stats.averageTransactionValue = stats.totalSales / stats.totalTransactions;
        stats.cashPayments += sale.total;
        stats.cardPayments += sale.total;
        stats.salesCount++;

        if (sale.isCredit) {
          stats.outstandingDebt += (sale.remainingAmount || 0);
        }
      }
    });

    stats.topSellingItems = calculateTopSellingItems(todaySales);
    stats.totalProfit = stats.totalSales - stats.totalExpenses;
    setDailyStats(stats);
  };

  const handlePrint = async () => {
    try {
      setIsPrinting(true);
      const reportHtml = generateReportHtml();
      
      if (!window.electron) {
        throw new Error('Electron API not available');
      }

      const result = await window.electron.printInvoice(reportHtml);
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to print report');
      }

      toast({
        title: language === 'ar' ? 'تم إرسال التقرير للطباعة' : 'Report sent to printer',
        description: language === 'ar' ? 'جاري الطباعة...' : 'Printing in progress...',
        variant: 'default'
      });

    } catch (error) {
      console.error('Print error:', error);
      toast({
        variant: 'destructive',
        title: language === 'ar' ? 'خطأ في الطباعة' : 'Print Error',
        description: language === 'ar' 
          ? 'تعذر الاتصال بالطابعة. يرجى التحقق من توصيل الطابعة والمحاولة مرة أخرى.'
          : error instanceof Error ? error.message : 'Could not connect to printer. Please check printer connection and try again.',
      });
    } finally {
      setIsPrinting(false);
    }
  };

  const handleExportPDF = () => {
    try {
      const doc = new jsPDF();
      const today = new Date();

      // Add title
      doc.setFontSize(20);
      doc.text(STORE_NAME, 105, 20, { align: 'center' });
      doc.setFontSize(12);
      doc.text(`Phone: ${STORE_PHONE}`, 105, 28, { align: 'center' });
      doc.text(texts.title, 105, 36, { align: 'center' });
      doc.text(formatDate(today), 105, 44, { align: 'center' });

      // Add statistics
      const stats = [
        [texts.totalRevenue, `$${dailyStats.totalSales.toFixed(2)}`],
        [texts.productProfit, `$${dailyStats.totalProfit.toFixed(2)}`],
        [texts.totalProfit, `$${dailyStats.totalProfit.toFixed(2)}`],
        [texts.totalExpenses, `$${dailyStats.totalExpenses.toFixed(2)}`],
        [texts.outstandingDebt, `$${dailyStats.outstandingDebt.toFixed(2)}`],
        [texts.totalRefunds, `$${dailyStats.totalRefunds.toFixed(2)}`],
        [texts.totalReturns, `$${dailyStats.totalReturns.toFixed(2)}`],
        [texts.salesCount, dailyStats.totalTransactions.toString()],
        [texts.refundCount, dailyStats.refundCount.toString()],
        [texts.returnCount, dailyStats.returnCount.toString()],
      ];

      (doc as any).autoTable({
        startY: 52,
        head: [[texts.title, '']],
        body: stats,
        theme: 'grid',
        headStyles: { fillColor: [41, 128, 185] },
      });

      // Add sales details
      const today = new Date().toISOString().split('T')[0];
      const todaySales = sales.filter(sale => sale.date.startsWith(today));

      const salesData = todaySales.map(sale => [
        formatDate(new Date(sale.date), 'HH:mm'),
        sale.debtorName || texts.cashCustomer,
        sale.items.map(item => `${item.productName} (${formatSaleItemQuantity(item, language)})`).join(', '),
        `$${sale.total.toFixed(2)}`,
        `$${sale.profit.toFixed(2)}`,
        sale.isRefund ? texts.refund :
        sale.isReplacement ? texts.return :
        sale.isCredit ? texts.credit : texts.cash,
      ]);

      (doc as any).autoTable({
        startY: (doc as any).lastAutoTable.finalY + 10,
        head: [[texts.time, texts.customer, texts.items, texts.total, texts.profit, texts.type]],
        body: salesData,
        theme: 'grid',
        headStyles: { fillColor: [41, 128, 185] },
      });

      // Save the PDF
      doc.save(`daily-report-${formatDate(today, 'DD-MM-YYYY')}.pdf`);

      toast({
        title: language === 'ar' ? 'تم تصدير التقرير' : 'Report Exported',
        description: language === 'ar' 
          ? 'تم حفظ التقرير بصيغة PDF بنجاح'
          : 'Report has been saved as PDF successfully',
      });
    } catch (error) {
      console.error('PDF export error:', error);
      toast({
        variant: 'destructive',
        title: language === 'ar' ? 'خطأ في التصدير' : 'Export Error',
        description: language === 'ar'
          ? 'حدث خطأ أثناء تصدير التقرير. يرجى المحاولة مرة أخرى.'
          : 'An error occurred while exporting the report. Please try again.',
      });
    }
  };

  const handleReset = () => {
    if (confirm(language === 'ar' ? 'هل أنت متأكد من تصفير التقرير؟' : 'Are you sure you want to reset the report?')) {
      calculateDailyStats();
      toast({
        title: language === 'ar' ? 'تم تصفير التقرير' : 'Report Reset',
        description: language === 'ar'
          ? 'تم تصفير إحصائيات اليوم بنجاح'
          : 'Daily statistics have been reset successfully',
      });
    }
  };

  const generateReportHtml = () => {
    const today = new Date();
    const todaySales = sales.filter(sale => sale.date.startsWith(today.toISOString().split('T')[0]));

    return `
      <html dir="${language === 'ar' ? 'rtl' : 'ltr'}">
        <head>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .stats { margin-bottom: 30px; }
            .stats-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
            .stat-item { padding: 10px; border: 1px solid #ddd; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: ${language === 'ar' ? 'right' : 'left'}; }
            th { background-color: #f5f5f5; }
            .total-row { font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="header">
            ${getStoreHeaderHtml(language)}
            <h2 style="margin: 10px 0 0; font-size: 18px;">${texts.title}</h2>
            <p>${formatDate(today)}</p>
          </div>

          <div class="stats">
            <div class="stats-grid">
              <div class="stat-item">
                <strong>${texts.totalRevenue}:</strong> $${dailyStats.totalSales.toFixed(2)}
              </div>
              <div class="stat-item">
                <strong>${texts.productProfit}:</strong> $${dailyStats.totalProfit.toFixed(2)}
              </div>
              <div class="stat-item">
                <strong>${texts.totalProfit}:</strong> $${dailyStats.totalProfit.toFixed(2)}
              </div>
              <div class="stat-item">
                <strong>${texts.totalExpenses}:</strong> $${dailyStats.totalExpenses.toFixed(2)}
              </div>
              <div class="stat-item">
                <strong>${texts.outstandingDebt}:</strong> $${dailyStats.outstandingDebt.toFixed(2)}
              </div>
              <div class="stat-item">
                <strong>${texts.totalRefunds}:</strong> $${dailyStats.totalRefunds.toFixed(2)}
              </div>
              <div class="stat-item">
                <strong>${texts.salesCount}:</strong> ${dailyStats.totalTransactions}
              </div>
              <div class="stat-item">
                <strong>${texts.refundCount}:</strong> ${dailyStats.refundCount}
              </div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>${texts.time}</th>
                <th>${texts.customer}</th>
                <th>${texts.items}</th>
                <th>${texts.total}</th>
                <th>${texts.profit}</th>
                <th>${texts.type}</th>
              </tr>
            </thead>
            <tbody>
              ${todaySales.map(sale => `
                <tr>
                  <td>${formatDate(new Date(sale.date), 'HH:mm')}</td>
                  <td>${sale.debtorName || texts.cashCustomer}</td>
                  <td>${sale.items.map(item => `${item.productName} (${formatSaleItemQuantity(item, language)})`).join(', ')}</td>
                  <td>$${sale.total.toFixed(2)}</td>
                  <td>$${sale.profit.toFixed(2)}</td>
                  <td>${
                    sale.isRefund ? texts.refund :
                    sale.isReplacement ? texts.return :
                    sale.isCredit ? texts.credit : texts.cash
                  }</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `;
  };

  const filterSalesByPeriod = (sales: Sale[], period: string): Sale[] => {
    const currentDate = new Date();
    const startDate = new Date();
    
    switch (period) {
      case 'today':
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'yesterday':
        startDate.setDate(currentDate.getDate() - 1);
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'last7days':
        startDate.setDate(currentDate.getDate() - 7);
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'last30days':
        startDate.setDate(currentDate.getDate() - 30);
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'thisMonth':
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'lastMonth':
        startDate.setMonth(currentDate.getMonth() - 1, 1);
        startDate.setHours(0, 0, 0, 0);
        break;
      default:
        startDate.setHours(0, 0, 0, 0);
    }

    return sales.filter(sale => {
      const saleDate = new Date(sale.date);
      return saleDate >= startDate && saleDate <= currentDate;
    });
  };

  const calculateTopSellingItems = (reportSales: Sale[]): { name: string; quantity: number }[] => {
    const itemMap = new Map<string, number>();

    reportSales.forEach(sale => {
      sale.items.forEach(item => {
        const currentQuantity = itemMap.get(item.productName) || 0;
        itemMap.set(item.productName, currentQuantity + getSaleItemSoldAmount(item));
      });
    });

    return Array.from(itemMap.entries())
      .map(([name, quantity]) => ({ name, quantity }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>{texts.title}</span>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={handlePrint}
              disabled={isPrinting}
            >
              <Printer className="w-4 h-4 mr-2" />
              {isPrinting ? (language === 'ar' ? 'جاري الطباعة...' : 'Printing...') : texts.print}
            </Button>
            <Button variant="outline" onClick={handleExportPDF}>
              <FileDown className="w-4 h-4 mr-2" />
              {texts.export}
            </Button>
            <Button variant="outline" onClick={handleReset}>
              <RotateCcw className="w-4 h-4 mr-2" />
              {texts.reset}
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            {language === 'ar' ? 'التقارير اليومية' : 'Daily Reports'}
          </h2>
          <p className="text-slate-600 dark:text-slate-400">
            {language === 'ar' 
              ? 'تقرير مفصل عن مبيعات اليوم وإحصائياتها'
              : 'Detailed report of today\'s sales and statistics'}
          </p>
        </div>

        {/* Time Period */}
        <div className="flex items-center gap-4">
          <div className="font-semibold text-slate-700 dark:text-slate-300">
            {language === 'ar' ? 'الفترة الزمنية:' : 'Time Period:'}
          </div>
          <Select
            value={timePeriod}
            onValueChange={setTimePeriod}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder={language === 'ar' ? 'اختر الفترة الزمنية' : 'Select time period'} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">
                {language === 'ar' ? 'اليوم' : 'Today'}
              </SelectItem>
              <SelectItem value="yesterday">
                {language === 'ar' ? 'الأمس' : 'Yesterday'}
              </SelectItem>
              <SelectItem value="last7days">
                {language === 'ar' ? 'آخر ٧ أيام' : 'Last 7 days'}
              </SelectItem>
              <SelectItem value="last30days">
                {language === 'ar' ? 'آخر ٣٠ يوم' : 'Last 30 days'}
              </SelectItem>
              <SelectItem value="thisMonth">
                {language === 'ar' ? 'هذا الشهر' : 'This month'}
              </SelectItem>
              <SelectItem value="lastMonth">
                {language === 'ar' ? 'الشهر الماضي' : 'Last month'}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          <div className="p-4 bg-white rounded-lg shadow">
            <h3 className="text-lg font-semibold text-gray-700">{texts.totalRevenue}</h3>
            <p className="text-2xl font-bold text-green-600">${dailyStats.totalSales.toFixed(2)}</p>
          </div>
          <div className="p-4 bg-white rounded-lg shadow">
            <h3 className="text-lg font-semibold text-gray-700">{texts.productProfit}</h3>
            <p className="text-2xl font-bold text-blue-600">${dailyStats.totalProfit.toFixed(2)}</p>
          </div>
          <div className="p-4 bg-white rounded-lg shadow">
            <h3 className="text-lg font-semibold text-gray-700">{texts.totalProfit}</h3>
            <p className="text-2xl font-bold text-purple-600">${dailyStats.totalProfit.toFixed(2)}</p>
          </div>
          <div className="p-4 bg-white rounded-lg shadow">
            <h3 className="text-lg font-semibold text-gray-700">{texts.outstandingDebt}</h3>
            <p className="text-2xl font-bold text-orange-600">${dailyStats.outstandingDebt.toFixed(2)}</p>
          </div>
          <div className="p-4 bg-white rounded-lg shadow">
            <h3 className="text-lg font-semibold text-gray-700">{texts.totalRefunds}</h3>
            <p className="text-2xl font-bold text-red-600">${dailyStats.totalRefunds.toFixed(2)}</p>
          </div>
          <div className="p-4 bg-white rounded-lg shadow">
            <h3 className="text-lg font-semibold text-gray-700">{texts.salesCount}</h3>
            <p className="text-2xl font-bold text-gray-600">{dailyStats.totalTransactions}</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="py-2 px-4 text-left">{texts.time}</th>
                <th className="py-2 px-4 text-left">{texts.customer}</th>
                <th className="py-2 px-4 text-left">{texts.items}</th>
                <th className="py-2 px-4 text-left">{texts.total}</th>
                <th className="py-2 px-4 text-left">{texts.profit}</th>
                <th className="py-2 px-4 text-left">{texts.type}</th>
              </tr>
            </thead>
            <tbody>
              {filterSalesByPeriod(sales, timePeriod)
                .map((sale, index) => (
                  <tr key={index} className="border-b">
                    <td className="py-2 px-4">{formatDate(new Date(sale.date), 'HH:mm')}</td>
                    <td className="py-2 px-4">{sale.debtorName || texts.cashCustomer}</td>
                    <td className="py-2 px-4">
                      {sale.items.map(item => `${item.productName} (${formatSaleItemQuantity(item, language)})`).join(', ')}
                    </td>
                    <td className="py-2 px-4">${sale.total.toFixed(2)}</td>
                    <td className="py-2 px-4">${sale.profit.toFixed(2)}</td>
                    <td className="py-2 px-4">
                      <span className={`px-2 py-1 rounded text-sm ${
                        sale.isRefund ? 'bg-red-100 text-red-800' :
                        sale.isReplacement ? 'bg-yellow-100 text-yellow-800' :
                        sale.isCredit ? 'bg-orange-100 text-orange-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {sale.isRefund ? texts.refund :
                         sale.isReplacement ? texts.return :
                         sale.isCredit ? texts.credit : texts.cash}
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}; 
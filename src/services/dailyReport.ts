import { Sale } from '@/types';
import { formatDate } from '@/lib/utils';
import { formatSaleItemQuantity } from '@/lib/weightUtils';
import { getStoreHeaderHtml } from '@/lib/storeConfig';

interface DailyStats {
  totalRevenue: number;
  productProfit: number;
  totalProfit: number;
  outstandingDebt: number;
  totalRefunds: number;
  totalReturns: number;
  totalExpenses: number;
  salesCount: number;
  refundCount: number;
  returnCount: number;
}

function generateDailyReportHtml(sales: Sale[], language: 'en' | 'ar' = 'en') {
  const texts = {
    title: language === 'ar' ? 'تقرير المبيعات اليومي' : 'Daily Sales Report',
    totalRevenue: language === 'ar' ? 'إجمالي الإيرادات' : 'Total Revenue',
    productProfit: language === 'ar' ? 'ربح المنتجات' : 'Product Profit',
    totalProfit: language === 'ar' ? 'إجمالي الربح' : 'Total Profit',
    outstandingDebt: language === 'ar' ? 'الديون المستحقة' : 'Outstanding Debt',
    totalRefunds: language === 'ar' ? 'إجمالي المرتجعات' : 'Total Refunds',
    totalReturns: language === 'ar' ? 'إجمالي المستبدل' : 'Total Returns',
    totalExpenses: language === 'ar' ? 'إجمالي المصروفات' : 'Total Expenses',
    salesCount: language === 'ar' ? 'عدد المبيعات' : 'Sales Count',
    refundCount: language === 'ar' ? 'عدد المرتجعات' : 'Refund Count',
    returnCount: language === 'ar' ? 'عدد المستبدل' : 'Return Count',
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

  const today = new Date().toISOString().split('T')[0];
  const todaySales = sales.filter(sale => sale.date.startsWith(today));

  // Get expenses for today from localStorage
  const expenses = JSON.parse(localStorage.getItem('expenses') || '[]');
  const todayExpenses = expenses.filter((expense: any) => expense.date.startsWith(today));
  const totalExpenses = todayExpenses.reduce((sum: number, expense: any) => sum + (expense.amount || 0), 0);

  const stats: DailyStats = {
    totalRevenue: 0,
    productProfit: 0,
    totalProfit: 0,
    outstandingDebt: 0,
    totalRefunds: 0,
    totalReturns: 0,
    totalExpenses: totalExpenses,
    salesCount: 0,
    refundCount: 0,
    returnCount: 0,
  };

  todaySales.forEach((sale) => {
    if (!Array.isArray(sale.items)) return;
    
    const total = typeof sale.total === 'number' ? sale.total : 0;

    if (sale.isRefund) {
      // For refunds:
      // - Add to totalRefunds
      // - Subtract from revenue
      // - Subtract the original profit (items will have negative profit)
      stats.totalRefunds += Math.abs(total);
      stats.refundCount++;
      stats.totalRevenue -= Math.abs(total);

      // Calculate the refund profit (will be negative)
      const refundProfit = sale.items.reduce((sum, item) => {
        // Each item's profit should be negative for refunds
        const itemProfit = Math.abs(item.profit || 0) * -1; // Make it negative
        return sum + itemProfit;
      }, 0);
      
      stats.productProfit += refundProfit; // This will subtract since refundProfit is negative

    } else if (sale.isReplacement) {
      // For replacements:
      // - Add to totalReturns
      // - Calculate profit difference like in Returns page
      stats.totalReturns += Math.abs(total);
      stats.returnCount++;

      // Split items into returned and replacement items
      const returnedItems = sale.items.filter(item => item.quantity < 0);
      const replacementItems = sale.items.filter(item => item.quantity > 0);

      // Calculate returned items profit (negative)
      const returnedProfit = returnedItems.reduce((sum, item) => {
        const itemProfit = Math.abs(item.profit || 0) * -1; // Make it negative
        return sum + itemProfit;
      }, 0);

      // Calculate replacement items profit (positive)
      const replacementProfit = replacementItems.reduce((sum, item) => {
        return sum + (item.profit || 0);
      }, 0);

      // Add the profit difference
      stats.productProfit += (replacementProfit + returnedProfit);

      // For revenue, we only add the total of the replacement sale
      // This matches the profit page calculation
      stats.totalRevenue += total;

    } else {
      // Regular sales
      stats.totalRevenue += total;
      stats.productProfit += sale.items.reduce((sum, item) => sum + (item.profit || 0), 0);
      stats.salesCount++;
      if (sale.isCredit) {
        stats.outstandingDebt += sale.remainingAmount || 0;
      }
    }
  });

  // Calculate total profit after expenses
  stats.totalProfit = stats.productProfit - stats.totalExpenses;

  const htmlRows = todaySales.map((sale) => {
    // Ensure profit is a number, default to 0 if undefined
    const profit = typeof sale.profit === 'number' ? sale.profit : 0;
    const total = typeof sale.total === 'number' ? sale.total : 0;
    
    return `
      <tr>
        <td>${formatDate(new Date(sale.date), 'HH:mm')}</td>
        <td>${sale.debtorName || texts.cashCustomer}</td>
        <td>${sale.items.map(item => `${item.productName} (${formatSaleItemQuantity(item, language)})`).join(', ')}</td>
        <td>$${total.toFixed(2)}</td>
        <td>$${profit.toFixed(2)}</td>
        <td>${
          sale.isRefund ? texts.refund :
          sale.isReplacement ? texts.return :
          sale.isCredit ? texts.credit : texts.cash
        }</td>
      </tr>
    `;
  }).join('');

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
        </style>
      </head>
      <body>
        <div class="header">
          ${getStoreHeaderHtml(language)}
          <h2 style="margin: 10px 0 0; font-size: 18px;">${texts.title}</h2>
          <p>${formatDate(new Date())}</p>
        </div>
        <div class="stats">
          <div class="stats-grid">
            <div class="stat-item"><strong>${texts.totalRevenue}:</strong> $${stats.totalRevenue.toFixed(2)}</div>
            <div class="stat-item"><strong>${texts.productProfit}:</strong> $${stats.productProfit.toFixed(2)}</div>
            <div class="stat-item"><strong>${texts.totalProfit}:</strong> $${stats.totalProfit.toFixed(2)}</div>
            <div class="stat-item"><strong>${texts.totalExpenses}:</strong> $${stats.totalExpenses.toFixed(2)}</div>
            <div class="stat-item"><strong>${texts.outstandingDebt}:</strong> $${stats.outstandingDebt.toFixed(2)}</div>
            <div class="stat-item"><strong>${texts.totalRefunds}:</strong> $${stats.totalRefunds.toFixed(2)}</div>
            <div class="stat-item"><strong>${texts.totalReturns}:</strong> $${stats.totalReturns.toFixed(2)}</div>
            <div class="stat-item"><strong>${texts.salesCount}:</strong> ${stats.salesCount}</div>
            <div class="stat-item"><strong>${texts.refundCount}:</strong> ${stats.refundCount}</div>
            <div class="stat-item"><strong>${texts.returnCount}:</strong> ${stats.returnCount}</div>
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
            ${htmlRows}
          </tbody>
        </table>
      </body>
    </html>
  `;
}

async function printDailyReport(language: 'en' | 'ar' = 'en') {
  const sales: Sale[] = JSON.parse(localStorage.getItem('sales') || '[]');
  const html = generateDailyReportHtml(sales, language);
  await window.electron.printInvoice(html);
}

export { generateDailyReportHtml, printDailyReport }; 
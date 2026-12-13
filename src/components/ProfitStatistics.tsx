import { useState, useEffect } from 'react';
import { TrendingUp, DollarSign, Receipt, ShoppingCart, Eye, EyeOff, Lock, Users } from 'lucide-react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, formatCurrency } from '@/lib/utils';
import { ProfitTrendsChart } from './ProfitTrendsChart';

// Fixed password for profit page
const PROFIT_PASSWORD = "1234";

interface SaleItem {
  quantity: number;
  price: number;
  profit: number;
}

interface Sale {
  date: string;
  items: SaleItem[];
  total: number;
  isRefund?: boolean;
  isReplacement?: boolean;
}

interface Expense {
  date: string;
  amount: number;
}

interface Debtor {
  id: string;
  name: string;
  totalDebt: number;
  sales: string[];
}

interface MonthlyData {
  revenue: number;
  expenses: number;
  profit: number;
  productProfit: number;
  profitMargin: number;
}

export const ProfitStatistics = () => {
  const [sales] = useLocalStorage<Sale[]>('sales', []);
  const [expenses] = useLocalStorage<Expense[]>('expenses', []);
  const [debtors] = useLocalStorage<Debtor[]>('debtors', []);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [settings] = useLocalStorage('settings', { language: 'en' });

  const texts = {
    // Page Header
    title: settings.language === 'ar' ? 'الأرباح والإحصائيات' : 'Profit & Statistics',
    lock: settings.language === 'ar' ? 'قفل' : 'Lock',
    
    // Summary Cards
    totalProfit: settings.language === 'ar' ? 'إجمالي الربح' : 'Total Profit',
    productProfitMinusExpenses: settings.language === 'ar' ? 'ربح المنتجات - المصروفات' : 'Product Profit - Expenses',
    productProfitOnly: settings.language === 'ar' ? 'ربح المنتجات فقط' : 'Product Profit Only',
    totalRevenue: settings.language === 'ar' ? 'إجمالي الإيرادات' : 'Total Revenue',
    totalExpenses: settings.language === 'ar' ? 'إجمالي المصروفات' : 'Total Expenses',
    outstandingDebt: settings.language === 'ar' ? 'الديون المستحقة' : 'Outstanding Debt',
    activeDebtors: settings.language === 'ar' ? 'مدين نشط' : 'active debtors',
    
    // Monthly Statistics
    monthlyStatistics: settings.language === 'ar' ? 'الإحصائيات الشهرية' : 'Monthly Statistics',
    revenue: settings.language === 'ar' ? 'الإيرادات' : 'Revenue',
    expenses: settings.language === 'ar' ? 'المصروفات' : 'Expenses',
    productProfit: settings.language === 'ar' ? 'ربح المنتجات' : 'Product Profit',
    profitMargin: settings.language === 'ar' ? 'هامش الربح' : 'Profit Margin',
    
    // Login Screen
    protectedContent: settings.language === 'ar' ? 'محتوى محمي' : 'Protected Content',
    enterPasswordPrompt: settings.language === 'ar' ? 'أدخل كلمة المرور لعرض إحصائيات الربح' : 'Enter password to view profit statistics',
    password: settings.language === 'ar' ? 'كلمة المرور' : 'Password',
    enterPassword: settings.language === 'ar' ? 'أدخل كلمة المرور' : 'Enter password',
    accessStatistics: settings.language === 'ar' ? 'الوصول للإحصائيات' : 'Access Statistics',
    incorrectPassword: settings.language === 'ar' ? 'كلمة المرور غير صحيحة' : 'Incorrect password',
  };

  const handleLogin = () => {
    if (password === PROFIT_PASSWORD) {
      setIsAuthenticated(true);
      setError('');
    } else {
      setError(texts.incorrectPassword);
    }
  };

  const calculateTotalProfit = () => {
    const productProfit = calculateProductProfit();
    const totalExpenses = expenses.reduce((sum, expense) => sum + (expense.amount || 0), 0);
    return productProfit - totalExpenses;
  };

  const calculateProductProfit = () => {
    return sales.reduce((sum, sale) => {
      if (!Array.isArray(sale.items)) return sum;

      // Sum up profits from all items in the sale
      const saleProfit = sale.items.reduce((itemSum, item) => {
        // For refunds and returns, the profit is already negative, so we add it (which effectively subtracts it)
        // For regular sales, we add the positive profit
        return itemSum + (item.profit || 0);
      }, 0);

      return sum + saleProfit;
    }, 0);
  };

  const calculateTotalRevenue = () => {
    return sales.reduce((sum, sale) => {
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
  };

  const getMonthlyData = () => {
    const monthlyStats: Record<string, MonthlyData> = {};

    // Get date range to ensure we have entries for all months
    let minDate = new Date();
    let maxDate = new Date(2000, 0, 1);

    // Find min and max dates from both sales and expenses
    sales.forEach(sale => {
      if (!sale.date) return;
      try {
      const date = new Date(sale.date);
        if (isNaN(date.getTime())) return; // Skip invalid dates
      if (date < minDate) minDate = date;
      if (date > maxDate) maxDate = date;
      } catch (error) {
        console.error('Invalid sale date:', sale.date);
        return;
      }
    });

    expenses.forEach(expense => {
      if (!expense.date) return;
      try {
      const date = new Date(expense.date);
        if (isNaN(date.getTime())) return; // Skip invalid dates
      if (date < minDate) minDate = date;
      if (date > maxDate) maxDate = date;
      } catch (error) {
        console.error('Invalid expense date:', expense.date);
        return;
      }
    });

    // If no valid dates found, return empty object
    if (minDate > maxDate) {
      return {};
    }

    // Create entries for all months in the range
    const currentDate = new Date(minDate);
    while (currentDate <= maxDate) {
      const monthKey = currentDate.toISOString().slice(0, 7);
      monthlyStats[monthKey] = {
        revenue: 0,
        expenses: 0,
        profit: 0,
        productProfit: 0,
        profitMargin: 0
      };
      currentDate.setMonth(currentDate.getMonth() + 1);
    }

    // Process sales for revenue and product profit
    sales.forEach((sale: Sale) => {
      if (!sale.date || !Array.isArray(sale.items)) return;
      
      try {
        const date = new Date(sale.date);
        if (isNaN(date.getTime())) return; // Skip invalid dates
        const month = date.toISOString().slice(0, 7);
        if (!monthlyStats[month]) return; // Skip if month not in range
      
      // Regular sales
      if (!sale.isRefund && !sale.isReplacement) {
        // Add to revenue
        monthlyStats[month].revenue += sale.total || 0;
        
        // Calculate and add product profit
        const saleProfit = sale.items.reduce((sum: number, item: SaleItem) => {
          // Ensure we're using the correct profit calculation
          const itemProfit = item.profit || 0;
          return sum + itemProfit;
        }, 0);
        monthlyStats[month].productProfit += saleProfit;
      }
      
      // Refunds
      else if (sale.isRefund) {
        // Subtract from revenue
        monthlyStats[month].revenue -= Math.abs(sale.total || 0);
        
        // Calculate and subtract product profit
        const refundProfit = sale.items.reduce((sum: number, item: SaleItem) => {
          const itemProfit = Math.abs(item.profit || 0);
          return sum + itemProfit;
        }, 0);
        monthlyStats[month].productProfit -= refundProfit;
      }
      
      // Product exchanges
      else if (sale.isReplacement) {
        const returnedItem = sale.items.find((item: SaleItem) => item.quantity < 0);
        const replacementItem = sale.items.find((item: SaleItem) => item.quantity > 0);

        if (returnedItem) {
          // Handle returned item
          const returnRevenue = Math.abs(returnedItem.quantity) * Math.abs(returnedItem.price || 0);
          monthlyStats[month].revenue -= returnRevenue;
          monthlyStats[month].productProfit -= Math.abs(returnedItem.profit || 0);
        }

        if (replacementItem) {
          // Handle replacement item
          const replaceRevenue = replacementItem.quantity * (replacementItem.price || 0);
          monthlyStats[month].revenue += replaceRevenue;
          monthlyStats[month].productProfit += replacementItem.profit || 0;
        }
        }
      } catch (error) {
        console.error('Error processing sale:', error);
        return;
      }
    });

    // Process expenses
    expenses.forEach((expense: Expense) => {
      if (!expense.date) return;
      try {
        const date = new Date(expense.date);
        if (isNaN(date.getTime())) return; // Skip invalid dates
        const month = date.toISOString().slice(0, 7);
        if (!monthlyStats[month]) return; // Skip if month not in range
      monthlyStats[month].expenses += expense.amount || 0;
      } catch (error) {
        console.error('Error processing expense:', error);
        return;
      }
    });

    // Calculate final profit and profit margin for each month
    Object.keys(monthlyStats).forEach((month) => {
      const stats = monthlyStats[month];
      
      // Ensure product profit is not negative
      stats.productProfit = Math.max(0, stats.productProfit);
      
      // Calculate total profit (product profit minus expenses)
      stats.profit = stats.productProfit - stats.expenses;
      
      // Calculate profit margin based on revenue
      if (stats.revenue > 0) {
        stats.profitMargin = (stats.profit / stats.revenue) * 100;
      } else {
        stats.profitMargin = 0;
      }
    });

    // Sort months in descending order
    const sortedStats: Record<string, MonthlyData> = {};
    Object.keys(monthlyStats)
      .sort((a, b) => b.localeCompare(a))
      .forEach(month => {
        sortedStats[month] = monthlyStats[month];
      });

    return sortedStats;
  };

  // If authenticated, show content
  if (isAuthenticated) {
    return (
      <div className="space-y-6" dir={settings.language === 'ar' ? 'rtl' : 'ltr'}>
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">{texts.title}</h2>
            <Button 
              onClick={() => {
                setIsAuthenticated(false);
                setPassword('');
                setError('');
              }}
              variant="outline"
              className="text-red-600 border-red-200 hover:bg-red-50"
            >
              <Lock className="w-4 h-4 mr-2" />
              {texts.lock}
            </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{texts.totalProfit}</p>
                <p className={`text-2xl font-bold ${calculateTotalProfit() >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  {formatCurrency(calculateTotalProfit())}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {texts.productProfitMinusExpenses}
                </p>
              </div>
              <TrendingUp className={`w-8 h-8 ${calculateTotalProfit() >= 0 ? 'text-green-500' : 'text-red-500'}`} />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{texts.productProfitOnly}</p>
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {formatCurrency(calculateProductProfit())}
                </p>
              </div>
              <ShoppingCart className="w-8 h-8 text-blue-500" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{texts.totalRevenue}</p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {formatCurrency(calculateTotalRevenue())}
                </p>
              </div>
              <DollarSign className="w-8 h-8 text-green-500" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{texts.totalExpenses}</p>
                <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                  {formatCurrency(expenses.reduce((sum, expense) => sum + (expense.amount || 0), 0))}
                </p>
              </div>
              <Receipt className="w-8 h-8 text-red-500" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{texts.outstandingDebt}</p>
                <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                  {formatCurrency(debtors.reduce((sum, debtor) => sum + (debtor.totalDebt || 0), 0))}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {debtors.length} {texts.activeDebtors}
                </p>
              </div>
              <Users className="w-8 h-8 text-orange-500" />
            </div>
          </div>
        </div>

        {/* Profit Trends Chart */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700" dir="ltr">
          <ProfitTrendsChart sales={sales} expenses={expenses} />
        </div>

        {/* Monthly Statistics */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">{texts.monthlyStatistics}</h3>
          <div className="space-y-3">
            {Object.entries(getMonthlyData())
                .map(([month, data]) => (
                  <div key={month} className="border border-slate-200 dark:border-slate-600 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-slate-800 dark:text-slate-200">
                        {formatDate(new Date(month + '-01'), 'MMMM YYYY')}
                      </h4>
                      <span className={`font-semibold ${data.profit >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                        {formatCurrency(data.profit)}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">{texts.revenue}: </span>
                        <span className="font-medium text-blue-600 dark:text-blue-400">{formatCurrency(data.revenue)}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">{texts.expenses}: </span>
                        <span className="font-medium text-red-600 dark:text-red-400">{formatCurrency(data.expenses)}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">{texts.productProfit}: </span>
                        <span className="font-medium text-purple-600 dark:text-purple-400">{formatCurrency(data.productProfit)}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">{texts.profitMargin}: </span>
                        <span className={`font-medium ${
                          data.profitMargin >= 20 ? 'text-green-600 dark:text-green-400' :
                          data.profitMargin >= 10 ? 'text-blue-600 dark:text-blue-400' :
                          'text-orange-600 dark:text-orange-400'
                        }`}>
                          {data.profitMargin.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
          </div>
        </div>
      </div>
    );
  }

  // Password protection screen
  return (
    <div className="flex items-center justify-center min-h-[60vh]" dir={settings.language === 'ar' ? 'rtl' : 'ltr'}>
      <div className="bg-white dark:bg-slate-800 rounded-xl p-8 shadow-lg border border-slate-200 dark:border-slate-700 w-full max-w-md">
        <div className="text-center mb-6">
          <Lock className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200">{texts.protectedContent}</h2>
          <p className="text-slate-500 dark:text-slate-400">{texts.enterPasswordPrompt}</p>
        </div>
        
        <div className="space-y-4">
          <div>
            <Label htmlFor="password" className="text-slate-700 dark:text-slate-200">{texts.password}</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                placeholder={texts.enterPassword}
                className="dark:bg-slate-700 dark:border-slate-600 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-500 dark:text-slate-400"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {error && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">{error}</p>
            )}
          </div>
          
          <Button onClick={handleLogin} className="w-full">
            <Lock className="w-4 h-4 mr-2" />
            {texts.accessStatistics}
          </Button>
        </div>
      </div>
    </div>
  );
};

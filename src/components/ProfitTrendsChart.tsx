import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useLocalStorage } from '@/hooks/useLocalStorage';

interface ProfitData {
  date: string;
  profit: number;
}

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

interface Props {
  sales: Sale[];
  expenses: Expense[];
}

export const ProfitTrendsChart = ({ sales, expenses }: Props) => {
  const [timeRange, setTimeRange] = useState<'7days' | '1month' | '1year'>('1month');
  const [chartData, setChartData] = useState<ProfitData[]>([]);
  const [settings] = useLocalStorage('settings', { language: 'en' });

  const texts = {
    profitTrends: settings.language === 'ar' ? 'مؤشرات الربح' : 'Profit Trends',
    last7Days: settings.language === 'ar' ? 'آخر 7 أيام' : 'Last 7 Days',
    lastMonth: settings.language === 'ar' ? 'الشهر الماضي' : 'Last Month',
    lastYear: settings.language === 'ar' ? 'السنة الماضية' : 'Last Year',
    sevenDays: settings.language === 'ar' ? '7 أيام' : '7 Days',
    oneMonth: settings.language === 'ar' ? 'شهر' : '1 Month',
    oneYear: settings.language === 'ar' ? 'سنة' : '1 Year',
    profit: settings.language === 'ar' ? 'الربح' : 'Profit'
  };

  const calculateDailyProfit = (date: string) => {
    // Get sales for this day
    const dailySales = sales.filter(sale => {
      if (!sale.date) return false;
      try {
        const saleDate = new Date(sale.date);
        if (isNaN(saleDate.getTime())) return false;
        return saleDate.toISOString().split('T')[0] === date;
      } catch (error) {
        console.error('Invalid sale date:', sale.date);
        return false;
      }
    });

    // Calculate sales profit
    const salesProfit = dailySales.reduce((sum, sale) => {
      if (!Array.isArray(sale.items)) return sum;
      return sum + sale.items.reduce((itemSum: number, item: SaleItem) => itemSum + (item.profit || 0), 0);
    }, 0);

    // Get expenses for this day
    const dailyExpenses = expenses.filter(expense => {
      if (!expense.date) return false;
      try {
        const expenseDate = new Date(expense.date);
        if (isNaN(expenseDate.getTime())) return false;
        return expenseDate.toISOString().split('T')[0] === date;
      } catch (error) {
        console.error('Invalid expense date:', expense.date);
        return false;
      }
    });

    // Calculate total expenses
    const totalExpenses = dailyExpenses.reduce((sum: number, expense: Expense) => sum + (expense.amount || 0), 0);

    // Return net profit
    return salesProfit - totalExpenses;
  };

  useEffect(() => {
    const generateChartData = () => {
      const today = new Date();
      const data: ProfitData[] = [];
      let startDate: Date;

      // Determine start date based on selected time range
      switch (timeRange) {
        case '7days':
          startDate = new Date(today);
          startDate.setDate(today.getDate() - 7);
          break;
        case '1month':
          startDate = new Date(today);
          startDate.setMonth(today.getMonth() - 1);
          break;
        case '1year':
          startDate = new Date(today);
          startDate.setFullYear(today.getFullYear() - 1);
          break;
        default:
          startDate = new Date(today);
          startDate.setMonth(today.getMonth() - 1);
      }

      // Generate data points
      for (let date = new Date(startDate); date <= today; date.setDate(date.getDate() + 1)) {
        try {
          if (isNaN(date.getTime())) continue; // Skip invalid dates
          const dateStr = date.toISOString().split('T')[0];
          const profit = calculateDailyProfit(dateStr);
          data.push({
            date: dateStr,
            profit: profit
          });
        } catch (error) {
          console.error('Error processing date:', date);
          continue;
        }
      }

      setChartData(data);
    };

    generateChartData();
  }, [timeRange, sales, expenses]);

  return (
    <Card className="w-full">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-2xl font-bold">
            {texts.profitTrends} ({timeRange === '7days' ? texts.last7Days : timeRange === '1month' ? texts.lastMonth : texts.lastYear})
          </CardTitle>
        </div>
        <div className="flex gap-2">
          <Button
            variant={timeRange === '7days' ? 'default' : 'outline'}
            onClick={() => setTimeRange('7days')}
          >
            {texts.sevenDays}
          </Button>
          <Button
            variant={timeRange === '1month' ? 'default' : 'outline'}
            onClick={() => setTimeRange('1month')}
          >
            {texts.oneMonth}
          </Button>
          <Button
            variant={timeRange === '1year' ? 'default' : 'outline'}
            onClick={() => setTimeRange('1year')}
          >
            {texts.oneYear}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[400px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{
                top: 5,
                right: 30,
                left: 20,
                bottom: 5,
              }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                tickFormatter={(date) => {
                  const d = new Date(date);
                  return timeRange === '1year'
                    ? formatDate(d, 'MMM')
                    : formatDate(d, 'DD MMM');
                }}
              />
              <YAxis
                tickFormatter={(value) => formatCurrency(value)}
              />
              <Tooltip
                formatter={(value: number) => [formatCurrency(value), texts.profit]}
                labelFormatter={(label) => formatDate(new Date(label))}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="profit"
                stroke="#4f46e5"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 8 }}
                name={texts.profit}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}; 
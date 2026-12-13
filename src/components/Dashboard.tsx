import { useState, useEffect, Dispatch, SetStateAction } from 'react';
import { Package, AlertTriangle, TrendingUp, DollarSign, Archive, CreditCard, Trophy, Eye, Calendar, Users, ChevronLeft, ChevronRight, ArrowUpDown, Banknote } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import type { LineProps, XAxisProps, YAxisProps, CartesianGridProps, TooltipProps, BarProps, PieProps } from 'recharts';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TimeFilter, TimeFilterType } from '@/components/TimeFilter';
import { Page } from '@/pages/Index';
import { formatDate } from '@/lib/utils';
import {
  formatWeightStock,
  getSaleItemRevenue,
  getSaleItemSoldAmount,
  isLowStock,
  isWeightProduct,
} from '@/lib/weightUtils';
import { Product, Sale, Debtor, TopSellingProduct } from '@/types';

interface DashboardProps {
  setCurrentPage?: Dispatch<SetStateAction<Page>>;
}

interface Settings {
  minStockThreshold: number;
  language: 'en' | 'ar';
}

interface Texts {
  dashboard: string;
  todayRevenue: string;
  totalProducts: string;
  inStock: string;
  filteredSales: string;
  revenue: string;
  outOfStock: string;
  needRestock: string;
  lowStock: string;
  itemsOrFewer: string;
  expiringSoon: string;
  within30Days: string;
  quickActions: string;
  addProduct: string;
  addInventory: string;
  makeSale: string;
  processTransaction: string;
  viewReports: string;
  analytics: string;
  manageDebtors: string;
  paymentTracking: string;
  salesOverview: string;
  stockDistribution: string;
  topProducts: string;
  recentSales: string;
  date: string;
  customer: string;
  products: string;
  type: string;
  total: string;
  status: string;
  cashCustomer: string;
  items: string;
  credit: string;
  cash: string;
  refund: string;
  replacement: string;
  completed: string;
  previous: string;
  next: string;
  page: string;
  of: string;
  sales: string;
  unitsSold: string;
  noSalesData: string;
  unitsLeft: string;
  units: string;
  wellStocked: string;
  productDetails: string;
  quantity: string;
  and: string;
  moreItems: string;
  inStockLabel: string;
  lowStockLabel: string;
  outOfStockLabel: string;
  showing: string;
  to: string;
  results: string;
}

interface StatCardProps {
  title: string;
  value: number | string;
  icon: React.ElementType;
  color: string;
  subtitle?: string;
  trend?: {
    isPositive: boolean;
    value: string | number;
  };
  onClick?: () => void;
  className?: string;
}

interface QuickActionCardProps {
  title: string;
  description: string;
  icon: React.ElementType;
  color: string;
  onClick?: () => void;
}

// Chart data types
interface ChartDataPoint {
  name: string;
  sales: number;
  profit: number;
}

interface StockDistributionPoint {
  name: string;
  value: number;
  color: string;
}

// Chart component types
const CustomLineChart = (LineChart as unknown) as React.ComponentType<any>;
const CustomLine = (Line as unknown) as React.ComponentType<any>;
const CustomXAxis = (XAxis as unknown) as React.ComponentType<any>;
const CustomYAxis = (YAxis as unknown) as React.ComponentType<any>;
const CustomCartesianGrid = (CartesianGrid as unknown) as React.ComponentType<any>;
const CustomTooltip = (Tooltip as unknown) as React.ComponentType<any>;
const CustomPieChart = (PieChart as unknown) as React.ComponentType<any>;
const CustomPie = (Pie as unknown) as React.ComponentType<any>;
const CustomCell = (Cell as unknown) as React.ComponentType<any>;

const formatDateTime = (date: string) => {
  // Convert to Cairo timezone for consistent display
  const d = new Date(date);
  const cairoDate = new Date(d.toLocaleString('en-US', { timeZone: 'Africa/Cairo' }));
  
  return {
    date: formatDate(cairoDate),
    time: formatDate(cairoDate, 'HH:mm')
  };
};

export const Dashboard = ({ setCurrentPage }: DashboardProps = {}) => {
  const [products] = useLocalStorage<Product[]>('products', []);
  const [sales] = useLocalStorage<Sale[]>('sales', []);
  const [debtors] = useLocalStorage<Debtor[]>('debtors', []);
  const [settings] = useLocalStorage<Settings>('settings', { 
    minStockThreshold: 5,
    language: 'en'
  });
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [selectedFilter, setSelectedFilter] = useState<TimeFilterType>('last7days');
  const [customDateRange, setCustomDateRange] = useState<{ from: Date | null; to: Date | null }>({
    from: null,
    to: null
  });
  const [currentSalesPage, setCurrentSalesPage] = useState(1);
  const salesPerPage = 20;
  const [currentLowStockPage, setCurrentLowStockPage] = useState(1);
  const lowStockPerPage = 4;

  // Language-dependent text
  const texts: Texts = {
    dashboard: settings.language === 'ar' ? 'لوحة التحكم' : 'Dashboard Overview',
    todayRevenue: settings.language === 'ar' ? 'إيرادات اليوم' : "Today's Revenue",
    totalProducts: settings.language === 'ar' ? 'إجمالي المنتجات' : 'Total Products',
    inStock: settings.language === 'ar' ? 'متوفر في المخزون' : 'in stock',
    filteredSales: settings.language === 'ar' ? 'المبيعات المصفاة' : 'Filtered Sales',
    revenue: settings.language === 'ar' ? 'الإيرادات' : 'revenue',
    outOfStock: settings.language === 'ar' ? 'نفذ من المخزون' : 'Out of Stock',
    needRestock: settings.language === 'ar' ? 'يحتاج إعادة تخزين' : 'Need to restock',
    lowStock: settings.language === 'ar' ? 'المخزون المنخفض' : 'Low Stock',
    itemsOrFewer: settings.language === 'ar' ? 'قطع أو أقل' : 'or fewer items',
    expiringSoon: settings.language === 'ar' ? 'ينتهي قريباً' : 'Expiring Soon',
    within30Days: settings.language === 'ar' ? 'خلال 30 يوم' : 'Within 30 days',
    quickActions: settings.language === 'ar' ? 'إجراءات سريعة' : 'Quick Actions',
    addProduct: settings.language === 'ar' ? 'إضافة منتج' : 'Add Product',
    addInventory: settings.language === 'ar' ? 'إضافة مخزون جديد' : 'Add new inventory',
    makeSale: settings.language === 'ar' ? 'إجراء عملية بيع' : 'Make Sale',
    processTransaction: settings.language === 'ar' ? 'اتمام المعاملة' : 'Process transaction',
    viewReports: settings.language === 'ar' ? 'عرض التقارير' : 'View Reports',
    analytics: settings.language === 'ar' ? 'التحليلات والتقارير' : 'Analytics & insights',
    manageDebtors: settings.language === 'ar' ? 'إدارة المدينين' : 'Manage Debtors',
    paymentTracking: settings.language === 'ar' ? 'تتبع الديون' : 'Payment tracking',
    salesOverview: settings.language === 'ar' ? 'نظرة عامة على المبيعات' : 'Sales Overview',
    stockDistribution: settings.language === 'ar' ? 'توزيع المخزون' : 'Stock Distribution',
    topProducts: settings.language === 'ar' ? 'أفضل 5 منتجات مبيعاً' : 'Top 5 Products by Sales',
    recentSales: settings.language === 'ar' ? 'المبيعات الأخيرة' : 'Recent Sales',
    date: settings.language === 'ar' ? 'التاريخ' : 'Date',
    customer: settings.language === 'ar' ? 'العميل' : 'Customer',
    products: settings.language === 'ar' ? 'المنتجات' : 'Products',
    type: settings.language === 'ar' ? 'النوع' : 'Type',
    total: settings.language === 'ar' ? 'الإجمالي' : 'Total',
    status: settings.language === 'ar' ? 'الحالة' : 'Status',
    cashCustomer: settings.language === 'ar' ? 'عميل نقدي' : 'Cash Customer',
    items: settings.language === 'ar' ? 'منتجات' : 'items',
    credit: settings.language === 'ar' ? 'مديون' : 'Credit',
    cash: settings.language === 'ar' ? 'نقدي' : 'Cash',
    refund: settings.language === 'ar' ? 'مسترجع' : 'Refund',
    replacement: settings.language === 'ar' ? 'استبدال' : 'Replacement',
    completed: settings.language === 'ar' ? 'مكتمل' : 'Completed',
    previous: settings.language === 'ar' ? 'السابق' : 'Previous',
    next: settings.language === 'ar' ? 'التالي' : 'Next',
    page: settings.language === 'ar' ? 'صفحة' : 'Page',
    of: settings.language === 'ar' ? 'من' : 'of',
    sales: settings.language === 'ar' ? 'مبيعات' : 'sales',
    unitsSold: settings.language === 'ar' ? 'وحدات مباعة' : 'units sold',
    noSalesData: settings.language === 'ar' ? 'لا توجد بيانات مبيعات' : 'No sales data available',
    unitsLeft: settings.language === 'ar' ? 'متبقي في المخزون' : 'left in stock',
    units: settings.language === 'ar' ? 'وحدات' : 'units',
    wellStocked: settings.language === 'ar' ? 'جميع المنتجات متوفرة بكميات كافية!' : 'All products well stocked!',
    productDetails: settings.language === 'ar' ? 'تفاصيل المنتجات' : 'Product Details',
    quantity: settings.language === 'ar' ? 'الكمية' : 'Quantity',
    and: settings.language === 'ar' ? 'و' : 'and',
    moreItems: settings.language === 'ar' ? 'منتجات أخرى' : 'more items',
    inStockLabel: settings.language === 'ar' ? 'متوفر' : 'In Stock',
    lowStockLabel: settings.language === 'ar' ? 'مخزون منخفض' : 'Low Stock',
    outOfStockLabel: settings.language === 'ar' ? 'نفذ من المخزون' : 'Out of Stock',
    showing: settings.language === 'ar' ? 'إظهار' : 'Showing',
    to: settings.language === 'ar' ? 'إلى' : 'to',
    results: settings.language === 'ar' ? 'النتائج' : 'results',
  };

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Helper function to filter data based on selected time period
  const getFilteredData = (data: Sale[]) => {
    const now = new Date();
    let startDate: Date;

    switch (selectedFilter) {
      case 'last7days':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'last30days':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'thisyear':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
      case 'custom':
        if (customDateRange.from && customDateRange.to) {
          return data.filter(sale => {
            const saleDate = new Date(sale.date);
            return saleDate >= customDateRange.from! && saleDate <= customDateRange.to!;
          });
        }
        return data;
      default:
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    return data.filter(sale => {
      const saleDate = new Date(sale.date);
      return saleDate >= startDate;
    });
  };

  // Get expired products
  const getExpiredProducts = () => {
    const today = new Date();
    return products.filter(product => {
      if (!product.expiryDate) return false;
      const expiryDate = new Date(product.expiryDate);
      return expiryDate <= today && product.quantity > 0;
    });
  };

  // Get products expiring soon (within 30 days but not expired)
  const getExpiringSoonProducts = () => {
    const today = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

    return products.filter(product => {
      if (!product.expiryDate) return false;
      const expiryDate = new Date(product.expiryDate);
      return expiryDate > today && expiryDate <= thirtyDaysFromNow && product.quantity > 0;
    });
  };

  const filteredSales = getFilteredData(sales);
  const expiredProducts = getExpiredProducts();
  const expiringSoonProducts = getExpiringSoonProducts();

  const totalProducts = products.length;
  const inStockProducts = products.filter(p => p.quantity > 0).length;
  const outOfStockProducts = products.filter(p => p.quantity === 0).length;
  const lowStockProducts = products.filter(p => isLowStock(p, settings.minStockThreshold));
  const totalSalesValue = filteredSales.reduce((sum, sale) => {
    const total = parseFloat(sale.total?.toString() || '0');
    return sum + (isNaN(total) ? 0 : total);
  }, 0);
  
  // Fix Money Owed calculation to handle NaN
  const totalMoneyOwed = debtors.reduce((sum, debtor) => {
    const remaining = parseFloat(debtor.remainingAmount?.toString() || '0');
    return sum + (isNaN(remaining) ? 0 : remaining);
  }, 0);

  const totalQuantityInStock = products.reduce((sum, product) => {
    if (isWeightProduct(product)) {
      return sum;
    }
    const quantity = parseFloat(product.quantity?.toString() || '0');
    return sum + (isNaN(quantity) ? 0 : quantity);
  }, 0);

  // Format numbers for display
  const formatNumber = (value: number): string => {
    return isNaN(value) ? '0' : value.toFixed(2);
  };

  const recentSales = filteredSales.slice(-5).reverse();

  // Today's sales
  const today = new Date().toISOString().split('T')[0];
  const todaySales = sales.filter(sale => sale.date.startsWith(today));
  const todayRevenue = todaySales.reduce((sum, sale) => sum + sale.total, 0);

  // Calculate top-selling products from filtered data
  const getTopSellingProducts = (): TopSellingProduct[] => {
    const productSalesMap = new Map<string, TopSellingProduct>();

    filteredSales.forEach(sale => {
      // Skip if no items array or if it's a refund
      if (!Array.isArray(sale.items) || sale.isRefund) return;

      sale.items.forEach(item => {
        const productId = item.productId?.toString() || '';
        const soldAmount = getSaleItemSoldAmount(item);
        const total = getSaleItemRevenue(item);

        const existing = productSalesMap.get(productId);
        if (existing) {
          existing.totalQuantitySold += soldAmount;
          existing.totalRevenue += total;
          existing.salesCount += 1;
        } else {
          productSalesMap.set(productId, {
            id: productId,
            name: item.productName || 'Unknown Product',
            totalQuantitySold: soldAmount,
            totalRevenue: total,
            salesCount: 1,
          });
        }
      });
    });

    return Array.from(productSalesMap.values())
      .sort((a, b) => b.totalQuantitySold - a.totalQuantitySold)
      .slice(0, 5);
  };

  const topSellingProducts = getTopSellingProducts();

  // Generate sales chart data based on selected filter
  const generateChartData = () => {
    let days = 7;
    if (selectedFilter === 'last30days') days = 30;
    else if (selectedFilter === 'thisyear') days = 365;
    else if (selectedFilter === 'custom' && customDateRange.from && customDateRange.to) {
      const diffTime = customDateRange.to.getTime() - customDateRange.from.getTime();
      days = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }

    const chartData = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const dailySales = filteredSales
        .filter(sale => sale.date.startsWith(dateStr))
        .reduce((sum, sale) => sum + sale.total, 0);
      
      chartData.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        sales: dailySales,
      });
    }
    return chartData;
  };

  // Stock distribution data
  const stockDistribution = [
    { 
      name: settings.language === 'ar' ? 'متوفر' : 'In Stock',
      value: inStockProducts, 
      color: '#10b981' 
    },
    { 
      name: settings.language === 'ar' ? 'مخزون منخفض' : 'Low Stock',
      value: lowStockProducts.length, 
      color: '#f59e0b' 
    },
    { 
      name: settings.language === 'ar' ? 'نفذ من المخزون' : 'Out of Stock',
      value: outOfStockProducts, 
      color: '#ef4444' 
    },
  ];

  const chartData = generateChartData();

  // Calculate pagination for sales
  const totalSalesPages = Math.ceil(filteredSales.length / salesPerPage);
  const paginatedSales = [...filteredSales]
    .reverse() // Reverse the entire array first
    .slice(
    (currentSalesPage - 1) * salesPerPage,
    currentSalesPage * salesPerPage
    ); // Then slice for pagination

  // Get low stock products sorted by quantity
  const getLowStockProducts = () => {
    return products
      .filter(product => isLowStock(product, settings.minStockThreshold))
      .sort((a, b) => a.quantity - b.quantity);
  };

  // Calculate pagination for low stock products
  const paginatedLowStockProducts = getLowStockProducts().slice(
    (currentLowStockPage - 1) * lowStockPerPage,
    currentLowStockPage * lowStockPerPage
  );
  const totalLowStockPages = Math.ceil(getLowStockProducts().length / lowStockPerPage);

  // Get status badge color and text
  const getStatusBadge = (sale: Sale) => {
    if (sale.isRefund) {
      return {
        color: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
        text: texts.refund
      };
    }
    if (sale.isReplacement) {
      return {
        color: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
        text: texts.replacement
      };
    }
    return {
      color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      text: texts.completed
    };
  };

  const StatCard = ({ title, value, icon: Icon, color, subtitle, trend, onClick, className }: StatCardProps) => (
    <Card className={`relative overflow-hidden transition-all duration-300 hover:shadow-lg hover:scale-105 group ${className || ''}`} onClick={onClick}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className={`p-3 rounded-xl bg-gradient-to-br ${color} shadow-lg group-hover:scale-110 transition-transform duration-300`}>
            <Icon className="w-6 h-6 text-white" />
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-1">
              {typeof value === 'number' ? value.toString() : value || '0'}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">{title}</p>
            {trend && (
              <p className={`text-xs ${trend.isPositive ? 'text-green-600' : 'text-red-600'} flex items-center justify-end gap-1 mt-1`}>
                <TrendingUp className={`w-3 h-3 ${trend.isPositive ? '' : 'rotate-180'}`} />
                {trend.value}
              </p>
            )}
          </div>
        </div>
        {subtitle && (
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-3 border-t border-slate-200 dark:border-slate-700 pt-3">
            {subtitle}
          </p>
        )}
      </CardContent>
    </Card>
  );

  const QuickActionCard = ({ title, description, icon: Icon, color, onClick }: QuickActionCardProps) => (
    <Card className="cursor-pointer transition-all duration-300 hover:shadow-lg hover:scale-105 group" onClick={onClick}>
      <CardContent className="p-6 text-center">
        <div className={`w-12 h-12 mx-auto mb-4 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
        <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">{title}</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>
      </CardContent>
    </Card>
  );

  // Quick action handlers
  const handleQuickAction = (page: Page) => {
    if (setCurrentPage) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header with Time Filter */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            {texts.dashboard}
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-2 flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            {formatDate(currentTime, 'DD/MM/YYYY')}
          </p>
        </div>

        <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4">
          <TimeFilter
            selectedFilter={selectedFilter}
            onFilterChange={setSelectedFilter}
            customDateRange={customDateRange}
            onCustomDateRangeChange={setCustomDateRange}
          />
          <div className="text-right">
            <p className="text-sm text-slate-500 dark:text-slate-400">{texts.todayRevenue}</p>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">${todayRevenue.toFixed(2)}</p>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <StatCard
          title={texts.totalProducts}
          value={totalProducts}
          icon={Package}
          color="from-blue-500 to-blue-600"
          subtitle={`${inStockProducts} ${texts.inStock}`}
        />
        <StatCard
          title={texts.filteredSales}
          value={filteredSales.length}
          icon={TrendingUp}
          color="from-green-500 to-green-600"
          subtitle={`$${formatNumber(totalSalesValue)} ${texts.revenue}`}
        />
        <StatCard
          title={texts.outOfStock}
          value={outOfStockProducts}
          icon={AlertTriangle}
          color="from-red-500 to-red-600"
          subtitle={texts.needRestock}
          onClick={() => setCurrentPage?.('reports')}
          className="cursor-pointer hover:scale-[1.02] transition-transform"
        />
        <StatCard
          title={texts.lowStock}
          value={lowStockProducts.length}
          icon={AlertTriangle}
          color="from-orange-500 to-orange-600"
          subtitle={`${settings.minStockThreshold} ${texts.itemsOrFewer}`}
          onClick={() => setCurrentPage?.('reports')}
          className="cursor-pointer hover:scale-[1.02] transition-transform"
        />
        <StatCard
          title={texts.expiringSoon}
          value={expiringSoonProducts.length}
          icon={Calendar}
          color="from-amber-500 to-amber-600"
          subtitle={texts.within30Days}
          onClick={() => setCurrentPage?.('reports')}
          className="cursor-pointer hover:scale-[1.02] transition-transform"
        />
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-600">
              <Eye className="w-5 h-5 text-white" />
            </div>
            {texts.quickActions}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <QuickActionCard
              title={texts.addProduct}
              description={texts.addInventory}
              icon={Package}
              color="from-blue-500 to-blue-600"
              onClick={() => handleQuickAction('products')}
            />
            <QuickActionCard
              title={texts.makeSale}
              description={texts.processTransaction}
              icon={DollarSign}
              color="from-green-500 to-green-600"
              onClick={() => handleQuickAction('sales')}
            />
            <QuickActionCard
              title={texts.viewReports}
              description={texts.analytics}
              icon={TrendingUp}
              color="from-purple-500 to-purple-600"
              onClick={() => handleQuickAction('reports')}
            />
            <QuickActionCard
              title={texts.manageDebtors}
              description={texts.paymentTracking}
              icon={Users}
              color="from-orange-500 to-orange-600"
              onClick={() => handleQuickAction('debtors')}
            />
          </div>
        </CardContent>
      </Card>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Sales Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              {texts.salesOverview}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <CustomLineChart data={chartData}>
                  <CustomCartesianGrid strokeDasharray="3 3" />
                  <CustomXAxis 
                    dataKey="date" 
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <CustomYAxis
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value: number) => `$${value}`}
                  />
                  <CustomTooltip />
                  <CustomLine
                    type="monotone"
                    dataKey="sales"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={false}
                  />
                </CustomLineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Stock Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-gradient-to-br from-green-500 to-green-600">
                <Archive className="w-5 h-5 text-white" />
              </div>
              {texts.stockDistribution}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] mt-4 relative">
              <ResponsiveContainer width="100%" height="100%">
                <CustomPieChart>
                  <CustomPie
                    data={stockDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {stockDistribution.map((entry, index) => (
                      <CustomCell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </CustomPie>
                  <CustomTooltip />
                </CustomPieChart>
              </ResponsiveContainer>
              <div className="absolute bottom-0 left-0 right-0">
                <div className="flex justify-center gap-6 mt-4">
                {stockDistribution.map((item, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                      <div className="flex flex-col items-center">
                        <span className="text-sm text-slate-600 dark:text-slate-400">
                          {item.name}
                        </span>
                        <span className="text-xs text-slate-500">{item.value}</span>
                      </div>
                  </div>
                ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Products and Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Top Selling Products */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-gradient-to-br from-violet-500 to-violet-600">
                <Trophy className="w-5 h-5 text-white" />
              </div>
              {texts.topProducts}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topSellingProducts.length > 0 ? (
                topSellingProducts.map((product, index) => (
                  <div
                    key={`top-selling-${product.id}`}
                    className="flex items-center justify-between p-4 bg-gradient-to-r from-violet-50/80 to-blue-50/80 dark:from-violet-900/20 dark:to-blue-900/20 rounded-xl border border-violet-200/50 dark:border-violet-800/50 hover:shadow-md transition-all duration-200"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white ${
                        index === 0 ? 'bg-gradient-to-r from-yellow-400 to-yellow-500' :
                        index === 1 ? 'bg-gradient-to-r from-gray-400 to-gray-500' :
                        index === 2 ? 'bg-gradient-to-r from-amber-600 to-amber-700' :
                        'bg-gradient-to-r from-slate-400 to-slate-500'
                      }`}>
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium text-slate-800 dark:text-slate-200">{product.name}</p>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          {product.salesCount} {texts.sales}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-lg font-bold text-violet-600 dark:text-violet-400">
                        {(() => {
                          const catalogProduct = products.find(p => p.id === product.id);
                          if (catalogProduct && isWeightProduct(catalogProduct)) {
                            return formatWeightStock(product.totalQuantitySold, settings.language);
                          }
                          return Math.round(product.totalQuantitySold);
                        })()}
                      </span>
                      <p className="text-xs text-slate-400">
                        {(() => {
                          const catalogProduct = products.find(p => p.id === product.id);
                          return catalogProduct && isWeightProduct(catalogProduct)
                            ? (settings.language === 'ar' ? 'مباع' : 'sold')
                            : texts.unitsSold;
                        })()}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <Trophy className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                  <p className="text-slate-500 dark:text-slate-400">{texts.noSalesData}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Low Stock Products */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-gradient-to-br from-orange-500 to-orange-600">
                <AlertTriangle className="w-5 h-5 text-white" />
              </div>
              {texts.lowStock}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {paginatedLowStockProducts.map(product => (
                  <div
                  key={product.id}
                  className="flex items-center justify-between p-4 rounded-xl bg-orange-50/50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-900/30"
                >
                  <div className="flex items-center gap-4">
                    {product.image && (
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-12 h-12 rounded-lg object-cover"
                      />
                    )}
                    <div>
                      <h4 className="font-medium text-slate-900 dark:text-slate-200">
                        {product.name}
                      </h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {isWeightProduct(product)
                          ? formatWeightStock(product.quantity, settings.language)
                          : `${product.quantity} ${texts.unitsLeft}`}
                      </p>
                    </div>
                    </div>
                    <div className="text-right">
                    <div className="font-medium text-orange-600 dark:text-orange-400">
                      {texts.lowStockLabel}
                    </div>
                    <div className="text-sm text-slate-500 dark:text-slate-400">
                      {texts.needRestock}
                  </div>
                  </div>
                </div>
              ))}

              {/* Pagination Controls */}
              {totalLowStockPages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-700">
                  <div className="text-sm text-slate-600 dark:text-slate-400">
                    {texts.showing} {((currentLowStockPage - 1) * lowStockPerPage) + 1} {texts.to} {Math.min(currentLowStockPage * lowStockPerPage, getLowStockProducts().length)} {texts.of} {getLowStockProducts().length} {texts.results}
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentLowStockPage(prev => Math.max(1, prev - 1))}
                      disabled={currentLowStockPage === 1}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    {Array.from({ length: totalLowStockPages }, (_, i) => i + 1).map(page => (
                      <Button
                        key={page}
                        variant={currentLowStockPage === page ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentLowStockPage(page)}
                        className={`w-9 ${currentLowStockPage === page ? 'bg-blue-600 text-white' : ''}`}
                      >
                        {page}
                      </Button>
                    ))}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentLowStockPage(prev => Math.min(totalLowStockPages, prev + 1))}
                      disabled={currentLowStockPage === totalLowStockPages}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {paginatedLowStockProducts.length === 0 && (
                <div className="text-center py-6">
                  <p className="text-slate-500 dark:text-slate-400">{texts.noSalesData}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Sales */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-br from-orange-500 to-orange-600">
              <CreditCard className="w-5 h-5 text-white" />
            </div>
            {texts.recentSales}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700">
                  <th className={`py-3 px-4 text-slate-500 dark:text-slate-400 font-medium ${settings.language === 'ar' ? 'text-right' : 'text-left'}`}>{texts.date}</th>
                  <th className={`py-3 px-4 text-slate-500 dark:text-slate-400 font-medium ${settings.language === 'ar' ? 'text-right' : 'text-left'}`}>{texts.customer}</th>
                  <th className={`py-3 px-4 text-slate-500 dark:text-slate-400 font-medium ${settings.language === 'ar' ? 'text-right' : 'text-left'}`}>{texts.products}</th>
                  <th className={`py-3 px-4 text-slate-500 dark:text-slate-400 font-medium ${settings.language === 'ar' ? 'text-right' : 'text-left'}`}>{texts.type}</th>
                  <th className={`py-3 px-4 text-slate-500 dark:text-slate-400 font-medium ${settings.language === 'ar' ? 'text-right' : 'text-left'}`}>{texts.total}</th>
                  <th className={`py-3 px-4 text-slate-500 dark:text-slate-400 font-medium ${settings.language === 'ar' ? 'text-right' : 'text-left'}`}>{texts.status}</th>
                </tr>
              </thead>
              <tbody>
                {paginatedSales.map((sale, index) => {
                  const datetime = formatDateTime(sale.timestamp);
                  return (
                    <tr 
                      key={sale.id}
                      className={`
                        border-b border-slate-100 dark:border-slate-800
                        ${index % 2 === 0 
                          ? 'bg-white dark:bg-slate-800' 
                          : 'bg-slate-50/80 dark:bg-slate-700/50'
                        }
                        hover:bg-slate-100 dark:hover:bg-slate-700/80 transition-colors
                      `}
                    >
                      <td className={`py-3 px-4 ${settings.language === 'ar' ? 'text-right' : 'text-left'}`}>
                        <div className="text-slate-800 dark:text-slate-200">{datetime.date}</div>
                        <div className="text-sm text-slate-500 dark:text-slate-400">{datetime.time}</div>
                      </td>
                      <td className={`py-3 px-4 ${settings.language === 'ar' ? 'text-right' : 'text-left'}`}>
                        <span className="text-slate-800 dark:text-slate-200">
                          {sale.debtorName || texts.cashCustomer}
                          {sale.debtorName && (
                            <span className="text-xs ml-2 text-orange-600 dark:text-orange-400">
                              ({settings.language === 'ar' ? 'مديون' : 'debit'})
                            </span>
                          )}
                        </span>
                      </td>
                      <td className={`py-3 px-4 ${settings.language === 'ar' ? 'text-right' : 'text-left'}`}>
                        <div>
                          <span className="text-slate-800 dark:text-slate-200">
                            {sale.items?.length || 0} {texts.items}
                          </span>
                          {sale.items && sale.items.length > 0 && (
                            <div className={`text-sm text-slate-500 dark:text-slate-400 mt-1 ${settings.language === 'ar' ? 'text-right' : 'text-left'}`}>
                              {sale.items.slice(0, 2).map((item, idx) => (
                                <div key={idx}>
                                  {item.productName} ×{item.quantity}
                                  {idx < Math.min(sale.items.length - 1, 1) && (
                                    <span className="mx-1">{settings.language === 'ar' ? '،' : ','}</span>
                                  )}
                                </div>
                              ))}
                              {sale.items.length > 2 && (
                                <div className="text-xs text-slate-400">
                                  {texts.and} {sale.items.length - 2} {texts.moreItems}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className={`py-3 px-4 ${settings.language === 'ar' ? 'text-right' : 'text-left'}`}>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          sale.isCredit 
                            ? 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'
                            : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                        }`}>
                          {sale.isCredit ? texts.credit : texts.cash}
                        </span>
                      </td>
                      <td className={`py-3 px-4 ${settings.language === 'ar' ? 'text-right' : 'text-left'}`}>
                        <span className="text-slate-800 dark:text-slate-200">
                          ${sale.total.toFixed(2)}
                        </span>
                      </td>
                      <td className={`py-3 px-4 ${settings.language === 'ar' ? 'text-right' : 'text-left'}`}>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          getStatusBadge(sale).color
                        }`}>
                          {getStatusBadge(sale).text}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Table Footer with Pagination */}
          {totalSalesPages > 1 && (
              <div className="flex items-center justify-between px-4 py-4 border-t border-slate-200 dark:border-slate-700">
                <div className="text-sm text-slate-600 dark:text-slate-400">
                  {texts.showing} {((currentSalesPage - 1) * salesPerPage) + 1} {texts.to} {Math.min(currentSalesPage * salesPerPage, filteredSales.length)} {texts.of} {filteredSales.length} {texts.results}
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentSalesPage(1)}
                    disabled={currentSalesPage === 1}
                    className="hidden sm:flex"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <ChevronLeft className="w-4 h-4 -ml-2" />
                  </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentSalesPage(prev => Math.max(1, prev - 1))}
                disabled={currentSalesPage === 1}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
                  {(() => {
                    let pages = [];
                    const maxVisible = 5;
                    let start = Math.max(1, currentSalesPage - 2);
                    let end = Math.min(totalSalesPages, start + maxVisible - 1);
                    
                    // Adjust start if we're near the end
                    if (end === totalSalesPages) {
                      start = Math.max(1, end - maxVisible + 1);
                    }

                    // Add first page if not in range
                    if (start > 1) {
                      pages.push(
                        <Button
                          key={1}
                          variant={currentSalesPage === 1 ? "default" : "outline"}
                          size="sm"
                          onClick={() => setCurrentSalesPage(1)}
                          className={`w-9 ${currentSalesPage === 1 ? 'bg-blue-600 text-white' : ''}`}
                        >
                          1
                        </Button>
                      );
                      if (start > 2) {
                        pages.push(
                          <span key="start-ellipsis" className="px-2 text-slate-400">...</span>
                        );
                      }
                    }

                    // Add pages in range
                    for (let i = start; i <= end; i++) {
                      pages.push(
                        <Button
                          key={i}
                          variant={currentSalesPage === i ? "default" : "outline"}
                          size="sm"
                          onClick={() => setCurrentSalesPage(i)}
                          className={`w-9 ${currentSalesPage === i ? 'bg-blue-600 text-white' : ''}`}
                        >
                          {i}
                        </Button>
                      );
                    }

                    // Add last page if not in range
                    if (end < totalSalesPages) {
                      if (end < totalSalesPages - 1) {
                        pages.push(
                          <span key="end-ellipsis" className="px-2 text-slate-400">...</span>
                        );
                      }
                      pages.push(
                        <Button
                          key={totalSalesPages}
                          variant={currentSalesPage === totalSalesPages ? "default" : "outline"}
                          size="sm"
                          onClick={() => setCurrentSalesPage(totalSalesPages)}
                          className={`w-9 ${currentSalesPage === totalSalesPages ? 'bg-blue-600 text-white' : ''}`}
                        >
                          {totalSalesPages}
                        </Button>
                      );
                    }

                    return pages;
                  })()}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentSalesPage(prev => Math.min(totalSalesPages, prev + 1))}
                disabled={currentSalesPage === totalSalesPages}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentSalesPage(totalSalesPages)}
                    disabled={currentSalesPage === totalSalesPages}
                    className="hidden sm:flex"
                  >
                    <ChevronRight className="w-4 h-4" />
                    <ChevronRight className="w-4 h-4 -ml-2" />
              </Button>
                </div>
            </div>
          )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
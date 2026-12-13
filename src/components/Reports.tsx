import { AlertTriangle, Calendar, Package, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/utils';
import { formatWeightStock, isLowStock, isWeightProduct } from '@/lib/weightUtils';
import { Product } from '@/types';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import React from 'react';

export const Reports = () => {
  const [products] = useLocalStorage<Product[]>('products', []);
  const [settings] = useLocalStorage('settings', { minStockThreshold: 5, language: 'en' });
  const [currentTable, setCurrentTable] = useState<'expiring' | 'expired' | 'outOfStock' | 'lowStock'>('expiring');

  // Get products nearing expiration (within 30 days)
  const getExpiringProducts = () => {
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

    return products.filter(product => {
      if (!product.expiryDate) return false;
      const expiryDate = new Date(product.expiryDate);
      const today = new Date();
      return expiryDate <= thirtyDaysFromNow && expiryDate > today && product.quantity > 0;
    });
  };

  // Get products with low stock
  const getLowStockProducts = () => {
    return products.filter(product => 
      isLowStock(product, settings.minStockThreshold)
    );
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

  // Get out of stock products
  const getOutOfStockProducts = () => {
    return products.filter(product => product.quantity === 0);
  };

  const expiringProducts = getExpiringProducts();
  const lowStockProducts = getLowStockProducts();
  const expiredProducts = getExpiredProducts();
  const outOfStockProducts = getOutOfStockProducts();

  const texts = {
    reportsAndAlerts: settings.language === 'ar' ? 'التقارير والتنبيهات' : 'Reports & Alerts',
    expiredProducts: settings.language === 'ar' ? 'المنتجات منتهية الصلاحية' : 'Expired Products',
    expiringSoon: settings.language === 'ar' ? 'منتجات تقترب من انتهاء الصلاحية' : 'Expiring Soon',
    lowStockItems: settings.language === 'ar' ? 'منتجات منخفضة المخزون' : 'Low Stock Items',
    outOfStock: settings.language === 'ar' ? 'نفذ من المخزون' : 'Out of Stock',
    items: settings.language === 'ar' ? 'عناصر' : 'items',
    product: settings.language === 'ar' ? 'المنتج' : 'Product',
    category: settings.language === 'ar' ? 'الفئة' : 'Category',
    stock: settings.language === 'ar' ? 'المخزون' : 'Stock',
    expiryDate: settings.language === 'ar' ? 'تاريخ انتهاء الصلاحية' : 'Expiry Date',
    status: settings.language === 'ar' ? 'الحالة' : 'Status',
    expired: settings.language === 'ar' ? 'منتهي الصلاحية' : 'Expired',
    daysAgo: settings.language === 'ar' ? 'منذ يوم' : 'days ago',
    daysLeft: settings.language === 'ar' ? 'يوم متبقي' : 'days left',
    needToRestock: settings.language === 'ar' ? 'يحتاج إعادة تخزين' : 'Need to restock',
    onlyLeft: settings.language === 'ar' ? 'فقط متبقي' : 'Only',
    left: settings.language === 'ar' ? 'متبقي' : 'left',
    noExpiredProducts: settings.language === 'ar' ? 'لا توجد منتجات منتهية الصلاحية' : 'No expired products',
    noExpiringProducts: settings.language === 'ar' ? 'لا توجد منتجات تقترب من انتهاء الصلاحية' : 'No products expiring soon',
    noLowStock: settings.language === 'ar' ? 'لا توجد منتجات منخفضة المخزون' : 'No low stock items',
    noOutOfStock: settings.language === 'ar' ? 'لا توجد منتجات نفذت من المخزون' : 'No out of stock items',
    actionRequired: settings.language === 'ar' ? 'إجراء مطلوب' : 'Action Required',
    removeExpired: settings.language === 'ar' ? 'إزالة' : 'Remove',
    expiredFromInventory: settings.language === 'ar' ? 'منتج منتهي الصلاحية من المخزون' : 'expired product(s) from inventory',
    checkExpiring: settings.language === 'ar' ? 'تحقق من' : 'Check',
    expiringWithin30: settings.language === 'ar' ? 'منتج ينتهي خلال 30 يوم' : 'product(s) expiring within 30 days',
    restockLow: settings.language === 'ar' ? 'إعادة تخزين' : 'Restock',
    lowInventoryItems: settings.language === 'ar' ? 'منتج منخفض المخزون' : 'low inventory item(s)',
    restockOutOfStock: settings.language === 'ar' ? 'إعادة تخزين' : 'Restock',
    outOfStockItems: settings.language === 'ar' ? 'منتج نفذ من المخزون' : 'out of stock item(s)',
    expiringProductsReport: settings.language === 'ar' ? 'تقرير المنتجات قريبة انتهاء الصلاحية' : 'Expiring Products Report',
    tableNavigation: settings.language === 'ar' ? 'التنقل بين الجداول' : 'Table Navigation',
    expiringSoonTitle: settings.language === 'ar' ? 'المنتجات التي تقترب من انتهاء الصلاحية' : 'Products Expiring Soon',
    expiredTitle: settings.language === 'ar' ? 'المنتجات منتهية الصلاحية' : 'Expired Products',
    outOfStockTitle: settings.language === 'ar' ? 'المنتجات التي نفذت من المخزون' : 'Out of Stock Products',
    lowStockTitle: settings.language === 'ar' ? 'المنتجات منخفضة المخزون' : 'Low Stock Products',
    previous: settings.language === 'ar' ? 'السابق' : 'Previous',
    next: settings.language === 'ar' ? 'التالي' : 'Next',
  };

  const tableData = {
    expiring: {
      title: texts.expiringSoonTitle,
      data: expiringProducts,
      icon: Calendar,
      color: 'text-orange-500'
    },
    expired: {
      title: texts.expiredTitle,
      data: expiredProducts,
      icon: AlertTriangle,
      color: 'text-red-500'
    },
    outOfStock: {
      title: texts.outOfStockTitle,
      data: outOfStockProducts,
      icon: Package,
      color: 'text-red-500'
    },
    lowStock: {
      title: texts.lowStockTitle,
      data: lowStockProducts,
      icon: Package,
      color: 'text-orange-500'
    }
  };

  const handlePrevious = () => {
    const tables: Array<'expiring' | 'expired' | 'outOfStock' | 'lowStock'> = ['expiring', 'expired', 'outOfStock', 'lowStock'];
    const currentIndex = tables.indexOf(currentTable);
    const newIndex = currentIndex === 0 ? tables.length - 1 : currentIndex - 1;
    setCurrentTable(tables[newIndex]);
  };

  const handleNext = () => {
    const tables: Array<'expiring' | 'expired' | 'outOfStock' | 'lowStock'> = ['expiring', 'expired', 'outOfStock', 'lowStock'];
    const currentIndex = tables.indexOf(currentTable);
    const newIndex = currentIndex === tables.length - 1 ? 0 : currentIndex + 1;
    setCurrentTable(tables[newIndex]);
  };

  const AlertCard = ({ title, count, icon: Icon, color, children }: any) => (
    <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
      <div className="flex items-center gap-3 mb-4">
        <div className={`p-3 rounded-lg bg-gradient-to-br ${color}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">{count} {texts.items}</p>
        </div>
      </div>
      {children}
    </div>
  );

  const ProductAlert = ({ product, alertType }: { product: Product; alertType: 'expiring' | 'expired' | 'low-stock' | 'out-of-stock' }) => {
    const getAlertDetails = () => {
      if (alertType === 'expired') {
        const daysExpired = Math.floor((new Date().getTime() - new Date(product.expiryDate).getTime()) / (1000 * 60 * 60 * 24));
        return {
          status: texts.expired,
          details: `${daysExpired} ${texts.daysAgo}`,
          color: 'text-red-600 dark:text-red-400'
        };
      } else if (alertType === 'expiring') {
        const daysToExpiry = Math.floor((new Date(product.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
        return {
          status: texts.expiringSoon,
          details: `${daysToExpiry} ${texts.daysLeft}`,
          color: 'text-yellow-600 dark:text-yellow-400'
        };
      } else if (alertType === 'out-of-stock') {
        return {
          status: texts.outOfStock,
          details: texts.needToRestock,
          color: 'text-red-600 dark:text-red-400'
        };
      } else {
        return {
          status: texts.lowStockItems,
          details: `${texts.onlyLeft} ${isWeightProduct(product) ? formatWeightStock(product.quantity, settings.language) : product.quantity} ${texts.left}`,
          color: 'text-orange-600 dark:text-orange-400'
        };
      }
    };

    const alert = getAlertDetails();

    return (
      <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg border border-slate-200 dark:border-slate-600 mr-4">
        <div>
          <p className="font-medium text-slate-800 dark:text-slate-200">{product.name}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">{product.category}</p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {texts.stock}: {isWeightProduct(product) ? formatWeightStock(product.quantity, settings.language) : product.quantity}
          </p>
        </div>
        <div className="text-right">
          <p className={`font-medium ${alert.color}`}>{alert.status}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">{alert.details}</p>
          {alertType !== 'low-stock' && alertType !== 'out-of-stock' && (
            <p className="text-xs text-slate-400 dark:text-slate-500">
              {formatDate(product.expiryDate)}
            </p>
          )}
        </div>
      </div>
    );
  };

  const isExpired = (expiryDate: string | undefined): boolean => {
    if (!expiryDate) return false;
    const today = new Date();
    const expiry = new Date(expiryDate);
    return expiry <= today;
  };

  return (
    <div className="space-y-6" dir={settings.language === 'ar' ? 'rtl' : 'ltr'}>
      <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">{texts.reportsAndAlerts}</h2>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-gradient-to-br from-red-500 to-red-600">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">{expiredProducts.length}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{texts.expiredProducts}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-gradient-to-br from-yellow-500 to-yellow-600">
              <Calendar className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">{expiringProducts.length}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{texts.expiringSoon}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-gradient-to-br from-orange-500 to-orange-600">
              <Package className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">{lowStockProducts.length}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{texts.lowStockItems}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-gradient-to-br from-red-500 to-red-600">
              <Package className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">{outOfStockProducts.length}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{texts.outOfStock}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Products Report Tables */}
      <Card>
        <CardHeader>
          <CardTitle>{texts.expiringProductsReport}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-4 flex-wrap">
              <Button
                variant={currentTable === 'expiring' ? 'default' : 'outline'}
                onClick={() => setCurrentTable('expiring')}
                className={`flex items-center gap-2 ${currentTable === 'expiring' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/20 dark:text-orange-400 hover:bg-orange-200 dark:hover:bg-orange-900/30' : ''}`}
              >
                <Calendar className="w-4 h-4" />
                {texts.expiringSoonTitle}
              </Button>
              <Button
                variant={currentTable === 'expired' ? 'default' : 'outline'}
                onClick={() => setCurrentTable('expired')}
                className={`flex items-center gap-2 ${currentTable === 'expired' ? 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/30' : ''}`}
              >
                <AlertTriangle className="w-4 h-4" />
                {texts.expiredTitle}
              </Button>
              <Button
                variant={currentTable === 'outOfStock' ? 'default' : 'outline'}
                onClick={() => setCurrentTable('outOfStock')}
                className={`flex items-center gap-2 ${currentTable === 'outOfStock' ? 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/30' : ''}`}
              >
                <Package className="w-4 h-4" />
                {texts.outOfStockTitle}
              </Button>
              <Button
                variant={currentTable === 'lowStock' ? 'default' : 'outline'}
                onClick={() => setCurrentTable('lowStock')}
                className={`flex items-center gap-2 ${currentTable === 'lowStock' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/20 dark:text-orange-400 hover:bg-orange-200 dark:hover:bg-orange-900/30' : ''}`}
              >
                <Package className="w-4 h-4" />
                {texts.lowStockTitle}
              </Button>
            </div>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700">
                      <th className={`py-3 px-4 ${settings.language === 'ar' ? 'text-right' : 'text-left'} font-medium`}>{texts.product}</th>
                      <th className={`py-3 px-4 ${settings.language === 'ar' ? 'text-right' : 'text-left'} font-medium`}>{texts.category}</th>
                      <th className={`py-3 px-4 ${settings.language === 'ar' ? 'text-right' : 'text-left'} font-medium`}>{texts.stock}</th>
                      <th className={`py-3 px-4 ${settings.language === 'ar' ? 'text-right' : 'text-left'} font-medium`}>{texts.expiryDate}</th>
                      <th className={`py-3 px-4 ${settings.language === 'ar' ? 'text-right' : 'text-left'} font-medium`}>{texts.status}</th>
                </tr>
              </thead>
              <tbody>
                    {tableData[currentTable].data.length > 0 ? (
                      tableData[currentTable].data.map((product, index) => (
                        <tr 
                          key={product.id} 
                          className={`border-b border-slate-200 dark:border-slate-700 ${
                            index % 2 === 0 
                              ? 'bg-white dark:bg-slate-800' 
                              : 'bg-slate-50 dark:bg-slate-800/50'
                          }`}
                        >
                          <td className={`py-3 px-4 ${settings.language === 'ar' ? 'text-right' : 'text-left'}`}>{product.name}</td>
                          <td className={`py-3 px-4 ${settings.language === 'ar' ? 'text-right' : 'text-left'}`}>
                      <Badge variant="secondary">{product.category}</Badge>
                    </td>
                          <td className={`py-3 px-4 ${settings.language === 'ar' ? 'text-right' : 'text-left'}`}>
                            {isWeightProduct(product) ? formatWeightStock(product.quantity, settings.language) : product.quantity}
                          </td>
                          <td className={`py-3 px-4 ${settings.language === 'ar' ? 'text-right' : 'text-left'}`}>
                            {currentTable === 'outOfStock' || currentTable === 'lowStock' 
                              ? '-' 
                              : formatDate(product.expiryDate)}
                          </td>
                          <td className={`py-3 px-4 ${settings.language === 'ar' ? 'text-right' : 'text-left'}`}>
                      <Badge
                        variant="outline"
                              className={`${
                                currentTable === 'expired' || currentTable === 'outOfStock'
                            ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-300'
                            : 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-300'
                              } ${settings.language === 'ar' ? 'mr-0' : 'ml-0'}`}
                      >
                              {currentTable === 'expired' ? texts.expired :
                               currentTable === 'outOfStock' ? texts.outOfStock :
                               currentTable === 'lowStock' ? texts.lowStockItems :
                               texts.expiringSoon}
                      </Badge>
                    </td>
                  </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-500 dark:text-slate-400">
                          {currentTable === 'expired' ? texts.noExpiredProducts :
                           currentTable === 'outOfStock' ? texts.noOutOfStock :
                           currentTable === 'lowStock' ? texts.noLowStock :
                           texts.noExpiringProducts}
                        </td>
                      </tr>
                    )}
              </tbody>
            </table>
              </div>
            </CardContent>
          </div>
        </CardContent>
      </Card>

      {/* Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expired Products */}
        <AlertCard
          title={texts.expiredProducts}
          count={expiredProducts.length}
          icon={AlertTriangle}
          color="from-red-500 to-red-600"
        >
          <div className="space-y-3 max-h-64 overflow-y-auto custom-scrollbar px-4 rounded-lg transition-all duration-200 hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
            {expiredProducts.length > 0 ? (
              expiredProducts.map(product => (
                <ProductAlert key={product.id} product={product} alertType="expired" />
              ))
            ) : (
              <p className="text-center py-4 text-slate-500 dark:text-slate-400">
                {texts.noExpiredProducts}
              </p>
            )}
          </div>
        </AlertCard>

        {/* Expiring Soon */}
        <AlertCard
          title={texts.expiringSoon}
          count={expiringProducts.length}
          icon={Calendar}
          color="from-yellow-500 to-yellow-600"
        >
          <div className="space-y-3 max-h-64 overflow-y-auto custom-scrollbar px-4 rounded-lg transition-all duration-200 hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
            {expiringProducts.length > 0 ? (
              expiringProducts.map(product => (
                <ProductAlert key={product.id} product={product} alertType="expiring" />
              ))
            ) : (
              <p className="text-center py-4 text-slate-500 dark:text-slate-400">
                {texts.noExpiringProducts}
              </p>
            )}
          </div>
        </AlertCard>
      </div>

      {/* Low Stock and Out of Stock Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock Products */}
        <AlertCard
          title={texts.lowStockItems}
          count={lowStockProducts.length}
          icon={Package}
          color="from-orange-500 to-orange-600"
        >
          <div className="space-y-3 max-h-64 overflow-y-auto custom-scrollbar px-4 rounded-lg transition-all duration-200 hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
            {lowStockProducts.length > 0 ? (
              lowStockProducts.map(product => (
                <ProductAlert key={product.id} product={product} alertType="low-stock" />
              ))
            ) : (
              <p className="text-center py-4 text-slate-500 dark:text-slate-400">
                {texts.noLowStock}
              </p>
            )}
          </div>
        </AlertCard>

        {/* Out of Stock Products */}
        <AlertCard
          title={texts.outOfStock}
          count={outOfStockProducts.length}
          icon={Package}
          color="from-red-500 to-red-600"
        >
          <div className="space-y-3 max-h-64 overflow-y-auto custom-scrollbar px-4 rounded-lg transition-all duration-200 hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
            {outOfStockProducts.length > 0 ? (
              outOfStockProducts.map(product => (
                <ProductAlert key={product.id} product={product} alertType="out-of-stock" />
              ))
            ) : (
              <p className="text-center py-4 text-slate-500 dark:text-slate-400">
                {texts.noOutOfStock}
              </p>
            )}
          </div>
        </AlertCard>
      </div>

      {/* Alert Summary */}
      {(expiredProducts.length > 0 || expiringProducts.length > 0 || lowStockProducts.length > 0 || outOfStockProducts.length > 0) && (
        <div className="bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-yellow-600 dark:text-yellow-400 mt-0.5" />
            <div>
              <h3 className="font-semibold text-yellow-800 dark:text-yellow-200 mb-2">
                {texts.actionRequired}
              </h3>
              <ul className="text-sm text-yellow-700 dark:text-yellow-300 space-y-1">
                {expiredProducts.length > 0 && (
                  <li>• {texts.removeExpired} {expiredProducts.length} {texts.expiredFromInventory}</li>
                )}
                {expiringProducts.length > 0 && (
                  <li>• {texts.checkExpiring} {expiringProducts.length} {texts.expiringWithin30}</li>
                )}
                {lowStockProducts.length > 0 && (
                  <li>• {texts.restockLow} {lowStockProducts.length} {texts.lowInventoryItems}</li>
                )}
                {outOfStockProducts.length > 0 && (
                  <li>• {texts.restockOutOfStock} {outOfStockProducts.length} {texts.outOfStockItems}</li>
                )}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

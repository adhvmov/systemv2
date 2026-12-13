import { useState } from 'react';
import { Plus, Package, RotateCcw, DollarSign, Search, Calendar, CheckCircle, X, AlertTriangle, TrendingUp } from 'lucide-react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/utils';
import { Product } from '@/types';
import {
  formatWeightStock,
  getLineProfit,
  getLineRevenue,
  getStockDeduction,
  isWeightProduct,
} from '@/lib/weightUtils';

interface ReturnItem {
  id: string;
  productId: string;
  productName: string;
  productBarcode: string;
  originalPrice: number;
  returnQuantity: number;
  returnType: 'replacement' | 'refund';
  reason: string;
  returnDate: string;
  timestamp: string;
  refundAmount: number;
  customerName?: string;
  replacementProductId?: string;
  replacementProductName?: string;
  replacementQuantity?: number;
  priceDifference?: number;
  profitDifference?: number;
}

export const Returns = () => {
  const [products, setProducts] = useLocalStorage<Product[]>('products', []);
  const [returns, setReturns] = useLocalStorage<ReturnItem[]>('returns', []);
  const [showReturnForm, setShowReturnForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errors, setErrors] = useState<{[key: string]: string}>({});
  const [settings] = useLocalStorage('settings', { language: 'en' });

  const [returnForm, setReturnForm] = useState({
    productId: '',
    returnQuantity: '',
    returnType: 'refund' as 'replacement' | 'refund',
    reason: '',
    customerName: '',
    replacementProductId: '',
    replacementQuantity: '',
  });

  const selectedProduct = products.find(p => p.id === returnForm.productId);
  const selectedReplacementProduct = products.find(p => p.id === returnForm.replacementProductId);
  
  const getReturnAmountValue = (product: Product, amount: number) =>
    getLineRevenue(product.sellingPrice, {
      quantity: isWeightProduct(product) ? 1 : amount,
      weightGrams: isWeightProduct(product) ? amount : undefined,
      saleType: product.saleType,
    });

  const getReturnProfitValue = (product: Product, amount: number) =>
    -Math.abs(getLineProfit(product.sellingPrice, product.purchasePrice, {
      quantity: isWeightProduct(product) ? 1 : amount,
      weightGrams: isWeightProduct(product) ? amount : undefined,
      saleType: product.saleType,
    }));

  const refundAmount = selectedProduct && returnForm.returnQuantity 
    ? getReturnAmountValue(selectedProduct, parseFloat(returnForm.returnQuantity))
    : 0;

  const returnedProductProfit = selectedProduct && returnForm.returnQuantity
    ? getReturnProfitValue(selectedProduct, parseFloat(returnForm.returnQuantity))
    : 0;

  const replacementAmount = selectedReplacementProduct && returnForm.replacementQuantity
    ? getReturnAmountValue(selectedReplacementProduct, parseFloat(returnForm.replacementQuantity))
    : 0;

  const priceDifference = replacementAmount - refundAmount;

  const returnedProfit = selectedProduct && returnForm.returnQuantity
    ? getReturnProfitValue(selectedProduct, parseFloat(returnForm.returnQuantity))
    : 0;

  const replacementProfit = selectedReplacementProduct && returnForm.replacementQuantity
    ? getLineProfit(
        selectedReplacementProduct.sellingPrice,
        selectedReplacementProduct.purchasePrice,
        {
          quantity: isWeightProduct(selectedReplacementProduct) ? 1 : parseFloat(returnForm.replacementQuantity),
          weightGrams: isWeightProduct(selectedReplacementProduct)
            ? parseFloat(returnForm.replacementQuantity)
            : undefined,
          saleType: selectedReplacementProduct.saleType,
        }
      )
    : 0;

  const profitDifference = replacementProfit - returnedProfit;

  const filteredProducts = products.filter(product =>
    (product.name?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
    (product.barcode?.includes(searchTerm) || false)
  );

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};

    if (!selectedProduct) {
      newErrors.product = texts.required;
    }

    if (!returnForm.returnQuantity || parseFloat(returnForm.returnQuantity) <= 0) {
      newErrors.quantity = texts.invalidQuantity;
    }

    if (returnForm.customerName && returnForm.customerName.length < 2) {
      newErrors.customerName = texts.customerNameLength;
    }

    if (returnForm.returnType === 'replacement') {
      if (!returnForm.replacementProductId) {
        newErrors.replacementProduct = texts.selectReplacementRequired;
      }
      if (!returnForm.replacementQuantity || parseFloat(returnForm.replacementQuantity) <= 0) {
        newErrors.replacementQuantity = texts.invalidQuantity;
      }
      
      // Check if there's enough stock of the replacement product
      if (returnForm.returnType === 'replacement' && selectedReplacementProduct) {
        const replacementQty = parseFloat(returnForm.replacementQuantity);
        const requiredStock = getStockDeduction(
          selectedReplacementProduct,
          replacementQty,
          isWeightProduct(selectedReplacementProduct) ? replacementQty : undefined
        );
        if (requiredStock > selectedReplacementProduct.quantity) {
          newErrors.replacementQuantity = texts.insufficientStock(
            isWeightProduct(selectedReplacementProduct)
              ? formatWeightStock(selectedReplacementProduct.quantity, settings.language)
              : selectedReplacementProduct.quantity
          );
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const resetReturnForm = () => {
    setReturnForm({
      productId: '',
      returnQuantity: '',
      returnType: 'refund',
      reason: '',
      customerName: '',
      replacementProductId: '',
      replacementQuantity: '',
    });
    setErrors({});
    setSearchTerm('');
    setShowReturnForm(false);
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsProcessing(true);

    try {
      if (!selectedProduct) return;

      const returnQuantity = parseFloat(returnForm.returnQuantity);
      const replacementQuantity = returnForm.replacementQuantity ? parseFloat(returnForm.replacementQuantity) : 0;
      
      // Early validation for replacement
      if (returnForm.returnType === 'replacement') {
        if (!selectedReplacementProduct) {
          setErrors({ replacementProduct: 'Please select a replacement product' });
          setIsProcessing(false);
          return;
        }
        
        if (replacementQuantity > selectedReplacementProduct.quantity) {
          setErrors({
            replacementQuantity: texts.insufficientStock(
              isWeightProduct(selectedReplacementProduct)
                ? formatWeightStock(selectedReplacementProduct.quantity, settings.language)
                : selectedReplacementProduct.quantity
            )
          });
          setIsProcessing(false);
          return;
        }

        // Prevent selecting the same product for replacement
        if (selectedProduct.id === selectedReplacementProduct.id) {
          setErrors({
            replacementProduct: 'Cannot replace with the same product'
          });
          setIsProcessing(false);
          return;
        }
      }

      // First update the products state to ensure stock changes are applied
      let updatedProducts;
      if (returnForm.returnType === 'refund') {
        // Update stock for refunded product
        updatedProducts = products.map(product => {
          if (product.id === selectedProduct.id) {
            const newQuantity = product.quantity + returnQuantity;
            console.log(`Refund: Updating ${product.name} stock: ${product.quantity} + ${returnQuantity} = ${newQuantity}`);
            return { ...product, quantity: newQuantity };
          }
          return product;
        });
      } else if (returnForm.returnType === 'replacement' && selectedReplacementProduct) {
        // Update stock for both products in replacement
        updatedProducts = products.map(product => {
          if (product.id === selectedProduct.id) {
            const newQuantity = product.quantity + returnQuantity;
            console.log(`Return: ${product.name} stock update: ${product.quantity} + ${returnQuantity} = ${newQuantity}`);
            return { ...product, quantity: newQuantity };
          }
          if (product.id === selectedReplacementProduct.id) {
            const newQuantity = product.quantity - replacementQuantity;
            if (newQuantity < 0) {
              throw new Error(`Insufficient stock for replacement product: ${selectedReplacementProduct.name}`);
            }
            console.log(`Replace: ${product.name} stock update: ${product.quantity} - ${replacementQuantity} = ${newQuantity}`);
            return { ...product, quantity: newQuantity };
          }
          return product;
        });
      }

      // Update products state and localStorage
      if (updatedProducts) {
        setProducts(updatedProducts);
        localStorage.setItem('products', JSON.stringify(updatedProducts));
      }

      const now = new Date();
      const newReturn: ReturnItem = {
        id: Date.now().toString(),
        productId: selectedProduct.id,
        productName: selectedProduct.name,
        productBarcode: selectedProduct.barcode,
        originalPrice: selectedProduct.sellingPrice,
        returnQuantity,
        returnType: returnForm.returnType,
        reason: returnForm.reason,
        returnDate: now.toISOString().split('T')[0],
        timestamp: now.toISOString(),
        refundAmount: returnForm.returnType === 'refund' ? refundAmount : 0,
        customerName: returnForm.customerName || undefined,
        replacementProductId: returnForm.replacementProductId || undefined,
        replacementProductName: selectedReplacementProduct?.name,
        replacementQuantity: replacementQuantity || undefined,
        priceDifference: returnForm.returnType === 'replacement' ? priceDifference : undefined,
        profitDifference: returnForm.returnType === 'replacement' ? profitDifference : undefined,
      };

      // Update returns list
      const updatedReturns = [...returns, newReturn];
      setReturns(updatedReturns);
      localStorage.setItem('returns', JSON.stringify(updatedReturns));

      // Get existing sales data
      const existingSales = JSON.parse(localStorage.getItem('sales') || '[]');

      if (returnForm.returnType === 'refund') {
        // Create a negative sale entry for refund with negative profit
        const refundSale = {
          id: Date.now().toString() + '_refund',
          items: [{
            productId: selectedProduct.id,
            productName: selectedProduct.name,
            quantity: isWeightProduct(selectedProduct) ? -1 : -returnQuantity,
            weightGrams: isWeightProduct(selectedProduct) ? -returnQuantity : undefined,
            saleType: selectedProduct.saleType ?? 'unit',
            price: selectedProduct.sellingPrice,
            purchasePrice: selectedProduct.purchasePrice,
            cost: selectedProduct.purchasePrice,
            profit: returnedProductProfit,
          }],
          total: -refundAmount,
          date: now.toISOString().split('T')[0],
          timestamp: now.toISOString(),
          isCredit: false,
          isRefund: true
        };

        // Add the refund entry to sales
        const updatedSales = [...existingSales, refundSale];
        localStorage.setItem('sales', JSON.stringify(updatedSales));

        // Update Product Profit
        const existingStats = JSON.parse(localStorage.getItem('profitStats') || '{}');
        existingStats.productProfit = (existingStats.productProfit || 0) - returnedProductProfit;
        localStorage.setItem('profitStats', JSON.stringify(existingStats));

      } else if (returnForm.returnType === 'replacement' && selectedReplacementProduct) {
        // Handle replacement with proper profit calculations
        const replacementSale = {
          id: Date.now().toString() + '_replacement',
          items: [
            {
              productId: selectedProduct.id,
              productName: selectedProduct.name,
              quantity: isWeightProduct(selectedProduct) ? -1 : -returnQuantity,
              weightGrams: isWeightProduct(selectedProduct) ? -returnQuantity : undefined,
              saleType: selectedProduct.saleType ?? 'unit',
              price: selectedProduct.sellingPrice,
              purchasePrice: selectedProduct.purchasePrice,
              cost: selectedProduct.purchasePrice,
              profit: returnedProfit,
            },
            {
              productId: selectedReplacementProduct.id,
              productName: selectedReplacementProduct.name,
              quantity: isWeightProduct(selectedReplacementProduct) ? 1 : replacementQuantity,
              weightGrams: isWeightProduct(selectedReplacementProduct) ? replacementQuantity : undefined,
              saleType: selectedReplacementProduct.saleType ?? 'unit',
              price: selectedReplacementProduct.sellingPrice,
              purchasePrice: selectedReplacementProduct.purchasePrice,
              cost: selectedReplacementProduct.purchasePrice,
              profit: replacementProfit,
            }
          ],
          total: priceDifference,
          date: now.toISOString().split('T')[0],
          timestamp: now.toISOString(),
          isCredit: false,
          isReplacement: true
        };

        // Add the replacement entry to sales
        const updatedSales = [...existingSales, replacementSale];
        localStorage.setItem('sales', JSON.stringify(updatedSales));

        // Update Product Profit
        const existingStats = JSON.parse(localStorage.getItem('profitStats') || '{}');
        existingStats.productProfit = (existingStats.productProfit || 0) - returnedProductProfit + replacementProfit;
        localStorage.setItem('profitStats', JSON.stringify(existingStats));
      }

      // Important: First close the form, then reset
      setShowReturnForm(false);
      // Use a small delay to ensure UI updates properly
      setTimeout(() => {
        setIsProcessing(false);
        resetReturnForm();
      }, 100);
    } catch (error) {
      console.error('Error processing return:', error);
      setErrors({ 
        submit: error instanceof Error ? error.message : 'Error processing return. Please try again.' 
      });
      setIsProcessing(false);
    }
  };

  const totalReturns = returns.length;
  const totalReturnedItems = returns.reduce((sum, returnItem) => sum + returnItem.returnQuantity, 0);
  
  // Calculate total amount paid out by the store (refunds and negative replacement differences)
  const totalAmount = returns.reduce((sum, returnItem) => {
    if (returnItem.returnType === 'refund') {
      // Add refund amount
      return sum + (returnItem.refundAmount || 0);
    } else if (returnItem.returnType === 'replacement' && returnItem.priceDifference) {
      // Only add negative price differences (where store pays customer)
      return sum + (returnItem.priceDifference < 0 ? Math.abs(returnItem.priceDifference) : 0);
    }
    return sum;
  }, 0);

  // Today's returns
  const today = new Date().toISOString().split('T')[0];
  const todayReturns = returns.filter(returnItem => returnItem.returnDate === today);

  const StatCard = ({ title, value, icon: Icon, color, subtitle }: any) => (
    <Card className="transition-all duration-300 hover:shadow-lg">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className={`p-3 rounded-xl bg-gradient-to-br ${color} shadow-sm`}>
            <Icon className="w-6 h-6 text-white" />
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">{value}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{title}</p>
            {subtitle && (
              <p className="text-xs text-slate-400 mt-1">{subtitle}</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const formatDateTime = (date: string) => {
    const d = new Date(date);
    return {
      date: formatDate(d),
      time: formatDate(d, 'HH:mm')
    };
  };

  const texts = {
    // Page Header
    title: settings.language === 'ar' ? 'إدارة المرتجعات' : 'Returns Management',
    subtitle: settings.language === 'ar' ? 'معالجة مرتجعات المنتجات وإدارة المخزون بكفاءة' : 'Process product returns and manage inventory efficiently',
    processReturn: settings.language === 'ar' ? 'معالجة مرتجع' : 'Process Return',

    // Stats Cards
    totalReturns: settings.language === 'ar' ? 'إجمالي المرتجعات' : 'Total Returns',
    itemsReturned: settings.language === 'ar' ? 'العناصر المرتجعة' : 'Items Returned',
    totalPaidOut: settings.language === 'ar' ? 'إجمالي المدفوعات' : 'Total Paid Out',
    todayReturns: settings.language === 'ar' ? 'مرتجعات اليوم' : 'Today\'s Returns',
    refundsAndPayments: settings.language === 'ar' ? 'المبالغ المستردة والمدفوعات' : 'Refunds & Store Payments',
    today: settings.language === 'ar' ? 'اليوم' : 'today',

    // Return Form
    searchProduct: settings.language === 'ar' ? 'بحث عن منتج' : 'Search Product',
    searchPlaceholder: settings.language === 'ar' ? 'البحث بالاسم أو الباركود' : 'Search by name or barcode',
    selectProduct: settings.language === 'ar' ? 'اختر المنتج *' : 'Select Product *',
    selectProductPlaceholder: settings.language === 'ar' ? 'اختر منتجاً' : 'Select a product',
    stock: settings.language === 'ar' ? 'المخزون' : 'Stock',
    returnQuantity: settings.language === 'ar' ? 'كمية المرتجع *' : 'Return Quantity *',
    returnWeightGrams: settings.language === 'ar' ? 'وزن المرتجع (جرام) *' : 'Return Weight (grams) *',
    enterQuantity: settings.language === 'ar' ? 'أدخل الكمية' : 'Enter quantity',
    enterGrams: settings.language === 'ar' ? 'أدخل الوزن بالجرام' : 'Enter weight in grams',
    returnType: settings.language === 'ar' ? 'نوع المرتجع' : 'Return Type',
    refund: settings.language === 'ar' ? 'استرجاع' : 'Refund',
    replacement: settings.language === 'ar' ? 'استبدال' : 'Replacement',
    customerName: settings.language === 'ar' ? 'اسم العميل' : 'Customer Name',
    enterCustomerName: settings.language === 'ar' ? 'أدخل اسم العميل' : 'Enter customer name',
    returnReason: settings.language === 'ar' ? 'سبب المرتجع' : 'Return Reason',
    reasonPlaceholder: settings.language === 'ar' ? 'اشرح سبب المرتجع (اختياري)...' : 'Explain the reason for return (optional)...',

    // Refund Details
    refundAmount: settings.language === 'ar' ? 'مبلغ الاسترداد' : 'Refund Amount',
    lostProfit: settings.language === 'ar' ? 'الربح المفقود' : 'Lost Profit',

    // Replacement Details
    replacementDetails: settings.language === 'ar' ? 'تفاصيل المنتج البديل' : 'Replacement Product Details',
    replacementProduct: settings.language === 'ar' ? 'المنتج البديل *' : 'Replacement Product *',
    selectReplacementProduct: settings.language === 'ar' ? 'اختر المنتج البديل' : 'Select a replacement product',
    replacementQuantity: settings.language === 'ar' ? 'كمية البديل *' : 'Replacement Quantity *',
    replacementWeightGrams: settings.language === 'ar' ? 'وزن البديل (جرام) *' : 'Replacement Weight (grams) *',
    enterReplacementQuantity: settings.language === 'ar' ? 'أدخل كمية البديل' : 'Enter replacement quantity',
    returnedProductValue: settings.language === 'ar' ? 'قيمة المنتج المرتجع' : 'Returned Product Value',
    lostProfitFromReturn: settings.language === 'ar' ? 'الربح المفقود من المرتجع' : 'Lost Profit from Return',
    replacementProductValue: settings.language === 'ar' ? 'قيمة المنتج البديل' : 'Replacement Product Value',
    netProfitChange: settings.language === 'ar' ? 'صافي تغير الربح' : 'Net Profit Change',

    // Buttons
    processing: settings.language === 'ar' ? 'جاري المعالجة...' : 'Processing...',
    cancel: settings.language === 'ar' ? 'إلغاء' : 'Cancel',

    // Returns List
    recentReturns: settings.language === 'ar' ? 'المرتجعات الأخيرة' : 'Recent Returns',
    returnsProcessed: settings.language === 'ar' ? 'مرتجع تمت معالجته' : 'returns processed',
    noReturns: settings.language === 'ar' ? 'لم تتم معالجة أي مرتجعات حتى الآن' : 'No returns processed yet',

    // Table Headers
    product: settings.language === 'ar' ? 'المنتج' : 'Product',
    customer: settings.language === 'ar' ? 'العميل' : 'Customer',
    quantity: settings.language === 'ar' ? 'الكمية' : 'Quantity',
    type: settings.language === 'ar' ? 'النوع' : 'Type',
    amount: settings.language === 'ar' ? 'المبلغ' : 'Amount',
    dateTime: settings.language === 'ar' ? 'التاريخ والوقت' : 'Date & Time',
    reason: settings.language === 'ar' ? 'السبب' : 'Reason',

    // Other
    notAvailable: settings.language === 'ar' ? 'غير متوفر' : 'N/A',
    replacedWith: settings.language === 'ar' ? 'استبدل بـ:' : 'Replaced with:',
    new: settings.language === 'ar' ? 'جديد:' : 'New:',
    storeReceives: settings.language === 'ar' ? 'المتجر يستلم:' : 'Store Receives:',
    storeReceived: settings.language === 'ar' ? 'استلم المتجر' : 'Store Received',
    storeRefunds: settings.language === 'ar' ? 'المتجر يسترجع:' : 'Store Refunds:',
    storeRefunded: settings.language === 'ar' ? 'استرجع المتجر' : 'Store Refunded',
    noReasonProvided: settings.language === 'ar' ? 'لم يتم تحديد السبب' : 'No reason provided',
    equalExchange: settings.language === 'ar' ? 'تبادل متساوي' : 'Equal Exchange',
    equalValueExchange: settings.language === 'ar' ? 'تبادل بنفس القيمة' : 'Equal Value Exchange',

    // Form Validation
    required: settings.language === 'ar' ? 'هذا الحقل مطلوب' : 'This field is required',
    invalidQuantity: settings.language === 'ar' ? 'الرجاء إدخال كمية صحيحة' : 'Please enter a valid quantity',
    customerNameLength: settings.language === 'ar' ? 'يجب أن يكون اسم العميل حرفين على الأقل' : 'Customer name must be at least 2 characters',
    selectReplacementRequired: settings.language === 'ar' ? 'الرجاء اختيار منتج بديل' : 'Please select a replacement product',
    insufficientStock: settings.language === 'ar' ? (qty: number | string) => `يتوفر فقط ${qty} للاستبدال` : (qty: number | string) => `Only ${qty} available for replacement`,
    sameProductError: settings.language === 'ar' ? 'لا يمكن الاستبدال بنفس المنتج' : 'Cannot replace with the same product',
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-red-600 to-orange-600 bg-clip-text text-transparent">
            {texts.title}
          </h2>
          <p className="text-slate-600 dark:text-slate-400 mt-2">
            {texts.subtitle}
          </p>
        </div>
        <Button
          onClick={() => setShowReturnForm(true)}
          className="bg-gradient-to-r from-red-500 to-orange-600 hover:from-red-600 hover:to-orange-700 text-white shadow-lg hover:shadow-xl transition-all duration-300"
        >
          <RotateCcw className="w-4 h-4 mr-2" />
          {texts.processReturn}
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title={texts.totalReturns}
          value={totalReturns}
          icon={RotateCcw}
          color="from-red-500 to-red-600"
          subtitle={`${todayReturns.length} ${texts.today}`}
        />
        <StatCard
          title={texts.itemsReturned}
          value={totalReturnedItems}
          icon={Package}
          color="from-orange-500 to-orange-600"
        />
        <StatCard
          title={texts.totalPaidOut}
          value={`$${totalAmount.toFixed(2)}`}
          icon={DollarSign}
          color="from-red-500 to-red-600"
          subtitle={texts.refundsAndPayments}
        />
        <StatCard
          title={texts.todayReturns}
          value={todayReturns.length}
          icon={Calendar}
          color="from-blue-500 to-blue-600"
        />
      </div>

      {/* Return Form */}
      {showReturnForm && (
        <Card className="shadow-xl border-0 bg-gradient-to-br from-white to-slate-50 dark:from-slate-800 dark:to-slate-900">
          <CardHeader className="pb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-r from-red-500 to-orange-600 rounded-xl flex items-center justify-center">
                  <RotateCcw className="w-6 h-6 text-white" />
                </div>
                <div>
                  <CardTitle className="text-2xl text-slate-800 dark:text-slate-200">Process Return</CardTitle>
                  <p className="text-slate-600 dark:text-slate-400">Process product return and update inventory</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={resetReturnForm}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleReturnSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="search" className="text-slate-700 dark:text-slate-300 font-semibold">Search Product</Label>
                  <div className="relative mt-2">
                    <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                    <Input
                      id="search"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 h-12 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl focus:ring-2 focus:ring-red-500"
                      placeholder={texts.searchPlaceholder}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="product" className="text-slate-700 dark:text-slate-300 font-semibold">Select Product *</Label>
                  <select
                    id="product"
                    value={returnForm.productId}
                    onChange={(e) => {
                      setReturnForm({ ...returnForm, productId: e.target.value });
                      setErrors({ ...errors, product: '' });
                    }}
                    aria-label={texts.selectProduct}
                    className={`mt-2 w-full h-12 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl px-4 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 ${errors.product ? 'focus:ring-red-500' : 'focus:ring-red-500'}`}
                  >
                    <option value="">{texts.selectProductPlaceholder}</option>
                    {filteredProducts.map(product => (
                      <option key={product.id} value={product.id}>
                        {product.name} - ${product.sellingPrice?.toFixed(2) || '0.00'}
                        {isWeightProduct(product) ? '/kg' : ''} ({texts.stock}: {isWeightProduct(product) ? formatWeightStock(product.quantity, settings.language) : product.quantity})
                      </option>
                    ))}
                  </select>
                  {errors.product && <p className="text-red-500 text-sm mt-1">{errors.product}</p>}
                </div>
                
                <div>
                  <Label htmlFor="returnQuantity" className="text-slate-700 dark:text-slate-300 font-semibold">
                    {selectedProduct && isWeightProduct(selectedProduct) ? texts.returnWeightGrams : texts.returnQuantity}
                  </Label>
                  <Input
                    id="returnQuantity"
                    type="number"
                    min="1"
                    value={returnForm.returnQuantity}
                    onChange={(e) => {
                      setReturnForm({ ...returnForm, returnQuantity: e.target.value });
                      setErrors({ ...errors, quantity: '' });
                    }}
                    className={`mt-2 h-12 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl focus:ring-2 ${errors.quantity ? 'focus:ring-red-500' : 'focus:ring-red-500'}`}
                    placeholder={selectedProduct && isWeightProduct(selectedProduct) ? texts.enterGrams : texts.enterQuantity}
                  />
                  {errors.quantity && <p className="text-red-500 text-sm mt-1">{errors.quantity}</p>}
                </div>
                
                <div>
                  <Label htmlFor="returnType" className="text-slate-700 dark:text-slate-300 font-semibold">Return Type</Label>
                  <select
                    id="returnType"
                    value={returnForm.returnType}
                    onChange={(e) => setReturnForm({ ...returnForm, returnType: e.target.value as 'replacement' | 'refund' })}
                    aria-label={texts.returnType}
                    className="mt-2 w-full h-12 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl px-4 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="refund">{texts.refund}</option>
                    <option value="replacement">{texts.replacement}</option>
                  </select>
                </div>
                
                <div>
                  <Label htmlFor="customerName" className="text-slate-700 dark:text-slate-300 font-semibold">Customer Name</Label>
                  <Input
                    id="customerName"
                    value={returnForm.customerName}
                    onChange={(e) => {
                      setReturnForm({ ...returnForm, customerName: e.target.value });
                      setErrors({ ...errors, customerName: '' });
                    }}
                    className={`mt-2 h-12 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl focus:ring-2 ${errors.customerName ? 'focus:ring-red-500' : 'focus:ring-red-500'}`}
                    placeholder={texts.enterCustomerName}
                  />
                  {errors.customerName && <p className="text-red-500 text-sm mt-1">{errors.customerName}</p>}
                </div>
              </div>

              <div>
                <Label htmlFor="reason" className="text-slate-700 dark:text-slate-300 font-semibold">Return Reason</Label>
                <Textarea
                  id="reason"
                  value={returnForm.reason}
                  onChange={(e) => {
                    setReturnForm({ ...returnForm, reason: e.target.value });
                    setErrors({ ...errors, reason: '' });
                  }}
                  className={`mt-2 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl resize-none focus:ring-2 ${errors.reason ? 'focus:ring-red-500' : 'focus:ring-red-500'}`}
                  rows={3}
                  placeholder={texts.reasonPlaceholder}
                />
                {errors.reason && <p className="text-red-500 text-sm mt-1">{errors.reason}</p>}
              </div>

              {returnForm.returnType === 'refund' && selectedProduct && returnForm.returnQuantity && (
                <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-4 border border-green-200 dark:border-green-800">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-5 h-5 text-green-600 dark:text-green-400" />
                      <span className="font-semibold text-green-700 dark:text-green-300">
                        {texts.refundAmount}: ${refundAmount.toFixed(2)}
                      </span>
                    </div>
                    <div className="h-px bg-slate-200 dark:bg-slate-600 my-1"></div>
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-red-600 dark:text-red-400" />
                      <span className="font-semibold text-red-700 dark:text-red-300">
                        {texts.lostProfit}: -${Math.abs(returnedProductProfit).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {returnForm.returnType === 'replacement' && (
                <div className="space-y-6 mt-6 p-4 bg-orange-50 dark:bg-orange-900/20 rounded-xl border border-orange-200 dark:border-orange-800">
                  <h3 className="font-semibold text-orange-800 dark:text-orange-200 flex items-center gap-2">
                    <Package className="w-5 h-5" />
                    {texts.replacementDetails}
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <Label htmlFor="replacementProduct" className="text-slate-700 dark:text-slate-300 font-semibold">
                        {texts.replacementProduct} *
                      </Label>
                      <select
                        id="replacementProduct"
                        value={returnForm.replacementProductId}
                        onChange={(e) => {
                          setReturnForm({ ...returnForm, replacementProductId: e.target.value });
                          setErrors({ ...errors, replacementProduct: '' });
                        }}
                        aria-label={texts.selectReplacementProduct}
                        className={`mt-2 w-full h-12 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl px-4 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 ${errors.replacementProduct ? 'focus:ring-red-500' : 'focus:ring-red-500'}`}
                      >
                        <option value="">{texts.selectProductPlaceholder}</option>
                        {products.map(product => (
                          <option key={product.id} value={product.id}>
                            {product.name} - ${product.sellingPrice?.toFixed(2) || '0.00'}
                        {isWeightProduct(product) ? '/kg' : ''} ({texts.stock}: {isWeightProduct(product) ? formatWeightStock(product.quantity, settings.language) : product.quantity})
                          </option>
                        ))}
                      </select>
                      {errors.replacementProduct && (
                        <p className="text-red-500 text-sm mt-1">{errors.replacementProduct}</p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="replacementQuantity" className="text-slate-700 dark:text-slate-300 font-semibold">
                        {selectedReplacementProduct && isWeightProduct(selectedReplacementProduct)
                          ? texts.replacementWeightGrams
                          : `${texts.replacementQuantity} *`}
                      </Label>
                      <Input
                        id="replacementQuantity"
                        type="number"
                        min="1"
                        value={returnForm.replacementQuantity}
                        onChange={(e) => {
                          setReturnForm({ ...returnForm, replacementQuantity: e.target.value });
                          setErrors({ ...errors, replacementQuantity: '' });
                        }}
                        className={`mt-2 h-12 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl focus:ring-2 ${errors.replacementQuantity ? 'focus:ring-red-500' : 'focus:ring-red-500'}`}
                        placeholder={selectedReplacementProduct && isWeightProduct(selectedReplacementProduct)
                          ? texts.enterGrams
                          : texts.enterReplacementQuantity}
                      />
                      {errors.replacementQuantity && (
                        <p className="text-red-500 text-sm mt-1">{errors.replacementQuantity}</p>
                      )}
                    </div>
                  </div>

                  {selectedReplacementProduct && returnForm.replacementQuantity && selectedProduct && returnForm.returnQuantity && (
                    <div className={`p-4 rounded-xl ${
                      priceDifference > 0 
                        ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800' 
                        : priceDifference < 0
                          ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                          : 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800'
                    }`}>
                      <div className="flex flex-col gap-2">
                        <div className="flex justify-between items-center text-sm">
                          <span>{texts.returnedProductValue}:</span>
                          <span className="font-medium">${refundAmount.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm text-red-600 dark:text-red-400">
                          <span>{texts.lostProfitFromReturn}:</span>
                          <span className="font-medium">-${Math.abs(returnedProfit).toFixed(2)}</span>
                        </div>
                        <div className="h-px bg-slate-200 dark:bg-slate-600 my-2"></div>
                        <div className="flex justify-between items-center text-sm">
                          <span>{texts.replacementProductValue}:</span>
                          <span className="font-medium">${replacementAmount.toFixed(2)}</span>
                        </div>
                        <div className="h-px bg-slate-200 dark:bg-slate-600 my-2"></div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <DollarSign className={`w-5 h-5 ${
                              priceDifference > 0 
                                ? 'text-green-600 dark:text-green-400'
                                : priceDifference < 0
                                  ? 'text-red-600 dark:text-red-400'
                                  : 'text-blue-600 dark:text-blue-400'
                            }`} />
                            <span className="font-semibold">
                              {priceDifference === 0 
                                ? texts.equalValueExchange
                                : priceDifference > 0
                                  ? texts.storeReceives
                                  : texts.storeRefunds
                              }
                            </span>
                          </div>
                          <span className={`font-bold ${
                            priceDifference > 0 
                              ? 'text-green-600 dark:text-green-400'
                              : priceDifference < 0
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-blue-600 dark:text-blue-400'
                          }`}>
                            ${Math.abs(priceDifference).toFixed(2)}
                          </span>
                        </div>

                        {/* Add Profit Difference Section */}
                        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-600">
                          <div className="flex justify-between items-center text-sm">
                            <span>{texts.returnedProductValue}:</span>
                            <span className="font-medium">${returnedProfit.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between items-center text-sm">
                            <span>{texts.replacementProductValue}:</span>
                            <span className="font-medium">${replacementProfit.toFixed(2)}</span>
                          </div>
                          <div className="h-px bg-slate-200 dark:bg-slate-600 my-2"></div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <TrendingUp className={`w-5 h-5 ${
                                profitDifference > 0 
                                  ? 'text-green-600 dark:text-green-400'
                                  : profitDifference < 0
                                    ? 'text-red-600 dark:text-red-400'
                                    : 'text-blue-600 dark:text-blue-400'
                              }`} />
                              <span className="font-semibold">{texts.netProfitChange}:</span>
                            </div>
                            <span className={`font-bold ${
                              profitDifference > 0 
                                ? 'text-green-600 dark:text-green-400'
                                : profitDifference < 0
                                  ? 'text-red-600 dark:text-red-400'
                                  : 'text-blue-600 dark:text-blue-400'
                            }`}>
                              ${profitDifference.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex gap-4 pt-4">
                <Button 
                  type="submit" 
                  disabled={!selectedProduct || isProcessing} 
                  className="flex-1 h-12 bg-gradient-to-r from-red-500 to-orange-600 hover:from-red-600 hover:to-orange-700 text-white rounded-xl font-semibold disabled:opacity-50"
                >
                  {isProcessing ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      {texts.processing}
                    </div>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      {texts.processReturn}
                    </>
                  )}
                </Button>
                <Button type="button" variant="cancel" onClick={resetReturnForm} className="px-8 h-12 rounded-xl">
                  {texts.cancel}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Returns List */}
      <Card className="shadow-lg">
        <CardHeader className="bg-gradient-to-r from-slate-50 to-red-50 dark:from-slate-800 dark:to-slate-700">
          <CardTitle className="flex items-center gap-3">
            <Package className="w-5 h-5" />
            {texts.recentReturns}
          </CardTitle>
          <p className="text-slate-600 dark:text-slate-400">{texts.returnsProcessed} {returns.length}</p>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            {returns.length > 0 ? (
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-700">
                  <tr>
                    <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.product}</th>
                    <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.customer}</th>
                    <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.quantity}</th>
                    <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.type}</th>
                    <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.amount}</th>
                    <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.dateTime}</th>
                    <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.reason}</th>
                  </tr>
                </thead>
                <tbody>
                  {returns.slice(-10).reverse().map((returnItem) => {
                    const datetime = formatDateTime(returnItem.timestamp);
                    return (
                      <tr key={returnItem.id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                        <td className="p-4">
                          <div>
                            <div className="font-semibold text-slate-800 dark:text-slate-200">
                              {returnItem.productName}
                              {returnItem.returnType === 'replacement' && returnItem.replacementProductName && (
                                <div className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                  {texts.replacedWith} {returnItem.replacementProductName}
                                </div>
                              )}
                            </div>
                            <div className="text-sm text-slate-500 dark:text-slate-400">{returnItem.productBarcode}</div>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="text-sm">
                            <div className="text-slate-800 dark:text-slate-200">{returnItem.customerName || texts.notAvailable}</div>
                          </div>
                        </td>
                        <td className="p-4">
                          <div>
                            <div className="font-semibold text-slate-800 dark:text-slate-200">
                              {returnItem.returnQuantity}
                            </div>
                            {returnItem.returnType === 'replacement' && returnItem.replacementQuantity && (
                              <div className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                {texts.new} {returnItem.replacementQuantity}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          <Badge variant={returnItem.returnType === 'refund' ? 'default' : 'secondary'}>
                            {returnItem.returnType === 'refund' ? texts.refund : texts.replacement}
                          </Badge>
                        </td>
                        <td className="p-4">
                          {returnItem.returnType === 'refund' ? (
                            <span className="font-semibold text-red-600 dark:text-red-400">
                              -${(returnItem.refundAmount || 0).toFixed(2)}
                            </span>
                          ) : returnItem.priceDifference ? (
                            <div>
                              <span className={`font-semibold ${
                                returnItem.priceDifference > 0 
                                  ? 'text-green-600 dark:text-green-400' 
                                  : 'text-red-600 dark:text-red-400'
                              }`}>
                                {returnItem.priceDifference > 0 ? '+' : '-'}${Math.abs(returnItem.priceDifference).toFixed(2)}
                              </span>
                              <div className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                {returnItem.priceDifference > 0 ? texts.storeReceived : texts.storeRefunded}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-600 dark:text-slate-400">{texts.equalExchange}</span>
                          )}
                        </td>
                        <td className="p-4 text-slate-600 dark:text-slate-400">
                          <div>
                            <div>{datetime.date}</div>
                            <div className="text-sm text-slate-500 dark:text-slate-400">
                              {datetime.time}
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-sm text-slate-600 dark:text-slate-400 max-w-xs">
                          {returnItem.reason || texts.noReasonProvided}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="p-8 text-center text-slate-500 dark:text-slate-400">
                {texts.noReturns}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

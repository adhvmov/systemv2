import { useState } from 'react';
import { Search, ShoppingCart, CreditCard, DollarSign, Printer, User, Plus, Minus, Trash2, Calendar, Package, ChevronLeft, ChevronRight, ArrowUpDown, Banknote } from 'lucide-react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/utils';
import { Product, Sale, SaleItem } from '@/types';
import {
  buildSaleItemFromCart,
  DEFAULT_SALE_GRAMS,
  formatSaleItemQuantity,
  formatWeightStock,
  getLineProfit,
  getLineRevenue,
  getSaleItemRevenue,
  getStockDeduction,
  isLowStock,
  isWeightProduct,
} from '@/lib/weightUtils';
import { getInvoiceFooterHtml, getStoreHeaderHtml } from '@/lib/storeConfig';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/components/ui/use-toast';

interface CartItem {
  product: Product;
  quantity: number;
  weightGrams?: number;
}

interface Debtor {
  id: string;
  name: string;
  totalDebt: number;
  sales: string[];
}

export const Sales = () => {
  const [products, setProducts] = useLocalStorage<Product[]>('products', []);
  const [sales, setSales] = useLocalStorage<Sale[]>('sales', []);
  const [debtors, setDebtors] = useLocalStorage<Debtor[]>('debtors', []);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCredit, setIsCredit] = useState(false);
  const [debtorName, setDebtorName] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [lastSale, setLastSale] = useState<Sale | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errors, setErrors] = useState<{[key: string]: string}>({});
  const [showPrintDialog, setShowPrintDialog] = useState(false);
  const [currentSalesPage, setCurrentSalesPage] = useState(1);
  const salesPerPage = 20;
  const [sortOption, setSortOption] = useState<'newest' | 'name'>('newest');
  const [quantityErrors, setQuantityErrors] = useState<{[key: string]: string}>({});
  const [selectedSaleForPrint, setSelectedSaleForPrint] = useState<Sale | null>(null);
  const [showErrorAlert, setShowErrorAlert] = useState(false);
  const [errorTitle, setErrorTitle] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [settings] = useLocalStorage('settings', { language: 'en', minStockThreshold: 5 });

  const { toast } = useToast();

  const texts = {
    // Page Header
    title: settings.language === 'ar' ? 'إدارة المبيعات' : 'Sales Management',
    subtitle: settings.language === 'ar' ? 'معالجة المعاملات وإدارة مبيعات العملاء' : 'Process transactions and manage customer sales',
    todayRevenue: settings.language === 'ar' ? 'إيرادات اليوم' : "Today's Revenue",
    printLastInvoice: settings.language === 'ar' ? 'طباعة آخر فاتورة' : 'Print Last Invoice',
    
    // Product Selection
    productSelection: settings.language === 'ar' ? 'اختيار المنتج' : 'Product Selection',
    searchPlaceholder: settings.language === 'ar' ? 'البحث عن المنتج بالاسم أو الباركود...' : 'Search for product by name or barcode...',
    noProductsFound: settings.language === 'ar' ? 'لم يتم العثور على منتجات' : 'No products found',
    noProductsInStock: settings.language === 'ar' ? 'لا توجد منتجات في المخزون' : 'No products in stock',
    
    // Cart Section
    cart: settings.language === 'ar' ? 'السلة' : 'Cart',
    items: settings.language === 'ar' ? 'في السلة' : 'items',
    emptyCart: settings.language === 'ar' ? 'السلة فارغة' : 'Your cart is empty',
    
    // Payment Section
    debtPayment: settings.language === 'ar' ? 'دفع بالدين' : 'Debt Payment',
    creditSale: settings.language === 'ar' ? 'بيع بالدين' : 'Dept Sale',
    customerName: settings.language === 'ar' ? 'اسم العميل' : 'Customer Name',
    customerNameLabel: settings.language === 'ar' ? 'اسم العميل مطلوب' : 'Customer Name *',
    enterCustomerName: settings.language === 'ar' ? 'أدخل اسم العميل' : 'Enter customer name',
    initialPayment: settings.language === 'ar' ? 'الدفعة الأولى' : 'Initial Payment',
    enterInitialPayment: settings.language === 'ar' ? 'أدخل مبلغ الدفعة الأولى' : 'Enter initial payment amount',
    
    // Cart Items
    quantity: settings.language === 'ar' ? 'الكمية' : 'Quantity',
    weightGrams: settings.language === 'ar' ? 'الوزن (جرام)' : 'Weight (grams)',
    perKg: settings.language === 'ar' ? 'لكل كجم' : 'per kg',
    weightProduct: settings.language === 'ar' ? 'بالوزن' : 'By weight',
    price: settings.language === 'ar' ? 'السعر' : 'Price',
    total: settings.language === 'ar' ? 'المجموع' : 'Total',
    totalAmount: settings.language === 'ar' ? 'المبلغ الإجمالي' : 'Total Amount',
    initialPaymentLabel: settings.language === 'ar' ? 'الدفعة الأولى' : 'Initial Payment',
    remainingDebt: settings.language === 'ar' ? 'الدين المتبقي' : 'Remaining Debt',
    completeSale: settings.language === 'ar' ? 'إتمام البيع' : 'Complete Sale',

    // Recent Sales
    recentSales: settings.language === 'ar' ? 'المبيعات الأخيرة' : 'Recent Sales',
    salesProcessed: settings.language === 'ar' ? 'عملية بيع تمت معالجتها' : 'sales processed',
    
    // Product Card
    stock: settings.language === 'ar' ? 'المخزون' : 'Stock',
    expires: settings.language === 'ar' ? 'تاريخ الانتهاء' : 'Expires',
    
    // Sort Options
    sortBy: settings.language === 'ar' ? 'ترتيب حسب' : 'Sort by',
    newest: settings.language === 'ar' ? 'الأحدث' : 'Newest',
    name: settings.language === 'ar' ? 'الاسم' : 'Name',

    // Error Messages
    addProductsToCart: settings.language === 'ar' ? 'الرجاء إضافة منتجات إلى السلة' : 'Please add products to cart',
    onlyAvailable: settings.language === 'ar' ? 'متوفر فقط' : 'Only available',
    customerNameRequired: settings.language === 'ar' ? 'اسم العميل مطلوب للبيع بالأجل' : 'Customer name is required for dept sales',
    paidAmountNegative: settings.language === 'ar' ? 'لا يمكن أن يكون المبلغ المدفوع سالباً' : 'Paid amount cannot be negative',
    paidAmountExceed: settings.language === 'ar' ? 'لا يمكن أن يتجاوز المبلغ المدفوع المبلغ الإجمالي' : 'Paid amount cannot exceed total amount',

    // Print Dialog
    printInvoice: settings.language === 'ar' ? 'طباعة الفاتورة' : 'Print Invoice',
    printInvoiceQuestion: settings.language === 'ar' ? 'هل تريد طباعة هذه الفاتورة؟' : 'Would you like to print this invoice?',
    cancel: settings.language === 'ar' ? 'إلغاء' : 'Cancel',
    skipPrinting: settings.language === 'ar' ? 'تخطي الطباعة' : 'Skip Printing',
    saleCompleted: settings.language === 'ar' ? 'تم إتمام البيع بنجاح' : 'Sale Completed Successfully',

    expired: settings.language === 'ar' ? 'منتهي الصلاحية' : 'Expired',
    expiresSoon: settings.language === 'ar' ? 'ينتهي قريباً' : 'Expires Soon',
    inCart: settings.language === 'ar' ? 'في السلة' : 'In Cart',
    lowStock: settings.language === 'ar' ? 'مخزون منخفض' : 'Low Stock',
    each: settings.language === 'ar' ? 'للواحد' : 'each',
    
    // Table Headers
    tableProducts: settings.language === 'ar' ? 'المنتجات' : 'Products',
    tableTotal: settings.language === 'ar' ? 'المجموع' : 'Total',
    tableType: settings.language === 'ar' ? 'نوع البيع' : 'Type',
    tableCustomer: settings.language === 'ar' ? 'العميل' : 'Customer',
    tableDatetime: settings.language === 'ar' ? 'التاريخ والوقت' : 'Date & Time',
    tableActions: settings.language === 'ar' ? 'الإجراءات' : 'Actions',
    
    // Sale Types
    cashSale: settings.language === 'ar' ? 'نقدي' : 'Cash',
    deptSale: settings.language === 'ar' ? 'بالدين' : 'Dept',
    
    // Pagination
    showing: settings.language === 'ar' ? 'عرض' : 'Showing',
    to: settings.language === 'ar' ? 'إلى' : 'to',
    of: settings.language === 'ar' ? 'من' : 'of',
    results: settings.language === 'ar' ? 'نتيجة' : 'results',
    itemTotal: settings.language === 'ar' ? 'المجموع الفرعي' : 'Subtotal',
    refund: settings.language === 'ar' ? 'مرتجع' : 'Refund',
    replacement: settings.language === 'ar' ? 'استبدال' : 'Replacement',
  };

  const getProductStatus = (product: Product) => {
    if (!product.expiryDate) return { 
      status: 'normal',
      color: 'bg-white'
    };
    
    const today = new Date();
    const expiry = new Date(product.expiryDate);
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(today.getDate() + 30);
    
    today.setHours(0, 0, 0, 0);
    expiry.setHours(0, 0, 0, 0);
    
    if (expiry <= today) {
      return { 
        status: 'expired',
        color: 'bg-red-200/80 dark:bg-red-900/30'
      };
    } else if (expiry < thirtyDaysFromNow) {
      return { 
        status: 'expiring',
        color: 'bg-orange-200/80 dark:bg-orange-900/30'
      };
    }
    return { 
      status: 'normal',
      color: 'bg-white dark:bg-slate-800'
    };
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'expired':
        return <Badge className="bg-white text-red-600 dark:bg-white/90 dark:text-red-600">Expired</Badge>;
      case 'expiring':
        return <Badge className="bg-white text-orange-600 dark:bg-white/90 dark:text-orange-600">Expires Soon</Badge>;
      default:
        return null;
    }
  };

  const filteredProducts = Array.isArray(products) ? products.filter(product => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = searchTerm === '' ||
      product.name.toLowerCase().includes(searchLower) ||
      (product.barcode && product.barcode.includes(searchTerm));
    return matchesSearch && product.quantity > 0;
  }) : [];

  const getCartLineTotal = (item: CartItem) => {
    return getLineRevenue(item.product.sellingPrice, {
      quantity: item.quantity,
      weightGrams: item.weightGrams,
      saleType: item.product.saleType,
    });
  };

  const addToCart = (product: Product) => {
    const weightBased = isWeightProduct(product);

    const existingItem = cart.find(item => item.product.id === product.id);
    if (existingItem) {
      if (weightBased) {
        const nextGrams = (existingItem.weightGrams ?? 0) + DEFAULT_SALE_GRAMS;
        if (nextGrams > product.quantity) {
          setQuantityErrors(prev => ({
            ...prev,
            [product.id]: settings.language === 'ar'
              ? `المتوفر فقط ${formatWeightStock(product.quantity, 'ar')}`
              : `Only ${formatWeightStock(product.quantity)} available in stock`,
          }));
          return;
        }
        setCart(cart.map(item =>
          item.product.id === product.id
            ? { ...item, weightGrams: nextGrams }
            : item
        ));
      } else {
        setCart(cart.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        ));
      }
    } else {
      setCart([...cart, {
        product,
        quantity: weightBased ? 0 : 1,
        weightGrams: weightBased ? DEFAULT_SALE_GRAMS : undefined,
      }]);
    }
  };

  const updateCartQuantity = (productId: string, newQuantity: number) => {
    const product = Array.isArray(products) ? products.find(p => p.id === productId) : null;
    if (!product || isWeightProduct(product)) return;

    if (newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }

    if (newQuantity > product.quantity) {
      setErrors({ ...errors, [`quantity_${productId}`]: `Only ${product.quantity} available` });
      return;
    }

    setCart(cart.map(item => 
      item.product.id === productId 
        ? { ...item, quantity: newQuantity }
        : item
    ));
    setErrors({ ...errors, [`quantity_${productId}`]: '' });
  };

  const updateCartWeight = (productId: string, grams: number) => {
    const product = products.find(p => p.id === productId);
    if (!product || !isWeightProduct(product)) return;

    setQuantityErrors(prev => ({ ...prev, [productId]: '' }));

    if (grams <= 0) {
      removeFromCart(productId);
      return;
    }

    if (grams > product.quantity) {
      setQuantityErrors(prev => ({
        ...prev,
        [productId]: settings.language === 'ar'
          ? `المتوفر فقط ${formatWeightStock(product.quantity, 'ar')}`
          : `Only ${formatWeightStock(product.quantity)} available in stock`,
      }));
      return;
    }

    setCart(cart.map(item =>
      item.product.id === productId
        ? { ...item, weightGrams: grams }
        : item
    ));
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.product.id !== productId));
  };

  const calculateTotal = () => {
    return cart.reduce((sum, item) => sum + getCartLineTotal(item), 0);
  };

  const showError = (title: string, message: string) => {
    setErrorTitle(settings.language === 'ar' ? 'خطأ' : title);
    setErrorMessage(settings.language === 'ar' ? message : message);
    setShowErrorAlert(true);
  };

  const printInvoice = async (sale: Sale) => {
    try {
        console.log('Starting print process for sale:', sale);
        
        // Check if we're in Electron
        if (!window.electron) {
            console.error('Electron API not available');
            throw new Error('This feature is only available in the desktop app');
        }

        // Check if printer API is available
        console.log('Checking Electron environment:', {
            hasElectron: !!window.electron,
            hasPrintFunction: !!window.electron?.printInvoice
        });

        // Generate invoice HTML
        const invoiceHTML = `
            <div style="padding: 20px; max-width: 800px; margin: 0 auto; font-family: Arial, sans-serif;">
                <div style="text-align: center; margin-bottom: 20px;">
                    ${getStoreHeaderHtml(settings.language)}
                    <p style="margin: 5px 0; color: #666;">Date: ${formatDate(new Date())}</p>
                </div>
                
                <div style="margin-bottom: 20px;">
                    <p style="margin: 5px 0;">Bill No: ${sale.id}</p>
                    <p style="margin: 5px 0;">Payment Mode: ${sale.isCredit ? 'Credit' : 'Cash'}</p>
                </div>

                <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
                    <thead>
                        <tr style="border-top: 1px solid #000; border-bottom: 1px solid #000;">
                            <th style="padding: 8px; text-align: left;">Item</th>
                            <th style="padding: 8px; text-align: center;">Qty</th>
                            <th style="padding: 8px; text-align: right;">Amt</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${sale.items.map(item => `
                            <tr style="border-bottom: 1px dotted #ccc;">
                                <td style="padding: 8px; text-align: left;">${item.productName}</td>
                                <td style="padding: 8px; text-align: center;">${formatSaleItemQuantity(item, settings.language)}</td>
                                <td style="padding: 8px; text-align: right;">${getSaleItemRevenue(item).toFixed(2)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>

                <div style="margin-bottom: 20px; text-align: right;">
                    <p style="margin: 5px 0;"><strong>Sub Total:</strong> ${sale.total.toFixed(2)}</p>
                    ${sale.discount ? `<p style="margin: 5px 0;"><strong>Discount:</strong> ${sale.discount.toFixed(2)}</p>` : ''}
                    <p style="margin: 5px 0; font-size: 18px;"><strong>TOTAL:</strong> ${(sale.total - (sale.discount || 0)).toFixed(2)}</p>
                </div>

                ${sale.isCredit ? `
                    <div style="margin-bottom: 20px; text-align: right;">
                        <p style="margin: 5px 0;"><strong>Paid Amount:</strong> ${(sale.paidAmount || 0).toFixed(2)}</p>
                        <p style="margin: 5px 0;"><strong>Remaining Balance:</strong> ${(sale.remainingAmount || 0).toFixed(2)}</p>
                    </div>
                ` : ''}

                <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px dotted #ccc;">
                    ${getInvoiceFooterHtml()}
                </div>
            </div>
        `;

        console.log('Generated invoice HTML, sending to printer...');

        // Send to printer
        const result = await window.electron.printInvoice(invoiceHTML);
        console.log('Print result:', result);
        
        if (!result.success) {
            console.error('Print failed:', result.error);
            throw new Error(result.error || 'Failed to print invoice');
        }

        toast({
            title: 'Print Success',
            description: 'Invoice has been sent to printer.',
            variant: 'default'
        });

    } catch (error) {
        console.error('Error printing invoice:', error);
        
        // Show more detailed error message
        let errorMessage = 'Failed to print invoice. Please check printer connection.';
        
        if (error instanceof Error) {
            if (error.message.includes('No printers found')) {
                errorMessage = 'No printers found. Please connect a printer and try again.';
            } else if (error.message.includes('No default printer')) {
                errorMessage = 'No default printer found. Please set a default printer in Windows settings.';
            } else {
                errorMessage = error.message;
            }
        }
            
        toast({
            title: 'Print Error',
            description: errorMessage,
            variant: 'destructive'
        });
    }
  };

  const handleProductClick = (product: Product) => {
    const existingItem = cart.find(item => item.product.id === product.id);
    if (existingItem) {
      removeFromCart(product.id);
    } else {
      addToCart(product);
    }
  };

  const handleSale = async () => {
    if (!validateSale()) {
      return;
    }

    setIsProcessing(true);

    try {
      const total = calculateTotal();
      const paidAmountNum = isCredit ? (parseFloat(paidAmount) || 0) : total;
      const remainingAmountNum = isCredit ? total - paidAmountNum : 0;

      const saleProfit = cart.reduce((sum, item) => {
        return sum + getLineProfit(
          item.product.sellingPrice,
          item.product.purchasePrice ?? 0,
          {
            quantity: item.quantity,
            weightGrams: item.weightGrams,
            saleType: item.product.saleType,
          }
        );
      }, 0);

      const profitMargin = total > 0 ? (saleProfit / total) * 100 : 0;
      const now = new Date();

      const saleId = Date.now().toString();
      
      const newSale: Sale = {
        id: saleId,
        items: cart.map(item => buildSaleItemFromCart(item.product, {
          quantity: item.quantity,
          weightGrams: item.weightGrams,
        })),
        total,
        profit: saleProfit,
        profitMargin,
        date: now.toISOString().split('T')[0],
        timestamp: now.toISOString(),
        isCredit,
        debtorName: isCredit ? debtorName : undefined,
        paidAmount: isCredit ? paidAmountNum : undefined,
        remainingAmount: isCredit ? remainingAmountNum : undefined,
        isRefund: false
      };

      // Update sales
      const currentSales = Array.isArray(sales) ? sales : [];
      setSales([...currentSales, newSale]);
      setLastSale(newSale);

      // Update product quantities
      const currentProducts = Array.isArray(products) ? products : [];
      const updatedProducts = currentProducts.map(product => {
        const cartItem = cart.find(item => item.product.id === product.id);
        if (cartItem) {
          const deduction = getStockDeduction(product, cartItem.quantity, cartItem.weightGrams);
          return { ...product, quantity: product.quantity - deduction };
        }
        return product;
      });
      setProducts(updatedProducts);

      // Handle credit sale
      if (isCredit && remainingAmountNum > 0) {
        const currentDebtors = Array.isArray(debtors) ? debtors : [];
        const existingDebtor = currentDebtors.find(d => d.name.toLowerCase() === debtorName.toLowerCase());
        
        if (existingDebtor) {
          setDebtors(currentDebtors.map(d => 
            d.id === existingDebtor.id
              ? { 
                  ...d, 
                  totalDebt: d.totalDebt + remainingAmountNum,
                  sales: [...(Array.isArray(d.sales) ? d.sales : []), saleId]
                }
              : d
          ));
        } else {
          const newDebtor: Debtor = {
            id: Date.now().toString(),
            name: debtorName,
            totalDebt: remainingAmountNum,
            sales: [saleId],
          };
          setDebtors([...currentDebtors, newDebtor]);
        }
      }

      // Show print dialog instead of printing automatically
      setShowPrintDialog(true);

      // Reset form
      setCart([]);
      setIsCredit(false);
      setDebtorName('');
      setPaidAmount('');
      setSearchTerm('');
      setErrors({});
    } catch (error) {
      console.error('Error processing sale:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  // Today's sales statistics
  const today = new Date().toISOString().split('T')[0];
  const safeSales = Array.isArray(sales) ? sales : [];
  const todaySales = safeSales.filter(sale => sale.date.startsWith(today));
  const todayRevenue = todaySales.reduce((sum, sale) => sum + sale.total, 0);

  const getProductCardStyle = (product: Product, isInCart: boolean) => {
    const lowStock = isLowStock(product, settings.minStockThreshold ?? 5);
    
    let baseStyle = `relative p-4 rounded-xl shadow-lg border transition-all duration-200 cursor-pointer overflow-hidden `;
    
    // Background and border colors
    if (isInCart) {
      baseStyle += 'bg-green-50/80 dark:bg-green-900/20 border-green-500/50 dark:border-green-500/30 hover:border-green-500 dark:hover:border-green-500/50 ';
    } else if (lowStock) {
      baseStyle += 'bg-orange-50/80 dark:bg-orange-900/20 border-orange-500/50 dark:border-orange-500/30 hover:border-orange-500 dark:hover:border-orange-500/50 ';
    } else {
      baseStyle += 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-blue-500/50 dark:hover:border-blue-500/30 ';
    }

    // Enhanced focus styles with smooth transition
    baseStyle += 'outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900 ';
    
    if (isInCart) {
      baseStyle += 'focus-visible:ring-green-500/50 dark:focus-visible:ring-green-500/40 ';
    } else if (lowStock) {
      baseStyle += 'focus-visible:ring-orange-500/50 dark:focus-visible:ring-orange-500/40 ';
    } else {
      baseStyle += 'focus-visible:ring-blue-500/50 dark:focus-visible:ring-blue-500/40 ';
    }

    // Hover effect
    baseStyle += 'hover:shadow-xl';

    return baseStyle;
  };

  const getSortedProducts = (products: Product[]) => {
    return [...products].sort((a, b) => {
      switch (sortOption) {
        case 'newest':
          return parseInt(b.id) - parseInt(a.id);
        case 'name':
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    });
  };

  const handleQuantityChange = (productId: string, increment: boolean | number) => {
    const cartItem = cart.find(item => item.product.id === productId);
    if (!cartItem || isWeightProduct(cartItem.product)) return;

    const product = products.find(p => p.id === productId);
    if (!product) return;

    const newQuantity = typeof increment === 'number'
      ? increment
      : increment
        ? cartItem.quantity + 1
        : cartItem.quantity - 1;

    setQuantityErrors(prev => ({ ...prev, [productId]: '' }));

    if (newQuantity > product.quantity) {
      setQuantityErrors(prev => ({ 
        ...prev, 
        [productId]: `Only ${product.quantity} items available in stock` 
      }));
      return;
    }

    if (newQuantity < 1) {
      removeFromCart(productId);
      return;
    }

    setCart(cart.map(item =>
      item.product.id === productId
        ? { ...item, quantity: newQuantity }
        : item
    ));
  };

  const formatDateTime = (date: string) => {
    const d = new Date(date);
    return {
      date: formatDate(d),
      time: formatDate(d, 'HH:mm')
    };
  };

  const handlePrintInvoice = (sale: Sale) => {
    setSelectedSaleForPrint(sale);
  };

  // Add error message translations
  const errorTexts = {
    insufficientStock: (name: string, qty: number | string) => settings.language === 'ar' 
      ? `لا يوجد مخزون كافٍ من ${name}. المتوفر: ${qty} فقط.`
      : `Insufficient stock for ${name}. Only ${qty} available.`,
    invalidQuantity: settings.language === 'ar'
      ? 'الرجاء إدخال كمية صحيحة'
      : 'Please enter a valid quantity',
    emptyCart: settings.language === 'ar'
      ? 'سلة المشتريات فارغة'
      : 'Cart is empty',
    error: settings.language === 'ar' ? 'خطأ' : 'Error',
    ok: settings.language === 'ar' ? 'موافق' : 'OK',
  };

  // Update error handling
  const validateSale = () => {
    if (cart.length === 0) {
      showError(errorTexts.error, errorTexts.emptyCart);
      return false;
    }

    for (const item of cart) {
      const product = products.find(p => p.id === item.product.id);
      if (!product) continue;

      if (isWeightProduct(product)) {
        const grams = item.weightGrams ?? 0;
        if (grams <= 0) {
          showError(errorTexts.error, errorTexts.invalidQuantity);
          return false;
        }
        if (grams > product.quantity) {
          showError(
            errorTexts.error,
            errorTexts.insufficientStock(
              product.name,
              formatWeightStock(product.quantity, settings.language)
            )
          );
          return false;
        }
        continue;
      }

      if (item.quantity > product.quantity) {
        showError(
          errorTexts.error,
          errorTexts.insufficientStock(product.name, product.quantity)
        );
        return false;
      }
    }

    return true;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 p-8">
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
            {texts.title}
          </h2>
          <p className="text-slate-600 dark:text-slate-400 mt-2">
            {texts.subtitle}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-sm text-slate-500 dark:text-slate-400">{texts.todayRevenue}</p>
            <p className="text-xl font-bold text-green-600 dark:text-green-400">${todayRevenue.toFixed(2)}</p>
          </div>
          {lastSale && (
            <Button
              onClick={() => handlePrintInvoice(lastSale)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
            >
              <Printer className="w-4 h-4" />
              {texts.printLastInvoice}
            </Button>
          )}
        </div>
      </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Product Selection - 3 parts */}
        <div className="lg:col-span-3">
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600">
                    <ShoppingCart className="w-5 h-5 text-white" />
                  </div>
                  {texts.productSelection}
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value as 'newest' | 'name')}
                    className="px-3 py-1 rounded-lg text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    aria-label={texts.sortBy}
                    title={texts.sortBy}
                  >
                    <option value="newest">{texts.newest}</option>
                    <option value="name">{texts.name}</option>
                  </select>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={texts.searchPlaceholder}
                    className="pl-10"
                  />
                </div>
                <div className="max-h-[calc(100vh-20rem)] overflow-y-auto space-y-2 pr-2 
                  scrollbar-thin scrollbar-track-transparent hover:scrollbar-track-slate-100/50 
                  dark:hover:scrollbar-track-slate-800/50 scrollbar-thumb-slate-200 
                  hover:scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700 
                  dark:hover:scrollbar-thumb-slate-600 scrollbar-thumb-rounded-full 
                  transition-colors duration-200">
                  {getSortedProducts(filteredProducts).length > 0 ? (
                    getSortedProducts(filteredProducts).map((product) => {
                      const status = getProductStatus(product);
                      const isInCart = cart.some(item => item.product.id === product.id);
                      const productLowStock = isLowStock(product, settings.minStockThreshold ?? 5);
                      const isExpired = status.status === 'expired';
                      const isExpiringSoon = status.status === 'expiring';
                      
                      return (
                        <div
                          key={product.id}
                          onClick={() => handleProductClick(product)}
                          className={getProductCardStyle(product, isInCart)}
                          tabIndex={0}
                          role="button"
                          onKeyPress={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              handleProductClick(product);
                            }
                          }}
                        >
                          {/* Status Badges */}
                          <div className="absolute top-3 right-3 flex flex-wrap gap-1.5 max-w-[70%] justify-end">
                            {isInCart && (
                              <Badge className="bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300 border-green-200 dark:border-green-800">
                                {texts.inCart}
                              </Badge>
                            )}
                            {productLowStock && (
                              <Badge className="bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300 border-orange-200 dark:border-orange-800">
                                {texts.lowStock}
                              </Badge>
                            )}
                            {isExpired && (
                              <Badge className="bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 border-red-200 dark:border-red-800">
                                {texts.expired}
                              </Badge>
                            )}
                            {isExpiringSoon && !isExpired && (
                              <Badge className="bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800">
                                {texts.expiresSoon}
                              </Badge>
                            )}
                          </div>

                          {/* Product Details */}
                          <div className="flex items-start gap-4">
                            <div className="flex-1 space-y-2">
                              <div className="min-h-[2.5rem]">
                                <h3 className="font-medium text-slate-800 dark:text-slate-200 text-lg leading-tight">
                              {product.name}
                            </h3>
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                  {product.category}
                                </span>
                              </div>

                              {/* Price */}
                              <div>
                                <span className="text-lg font-bold text-slate-800 dark:text-slate-200">
                                  ${product.sellingPrice.toFixed(2)}
                                  {isWeightProduct(product) && (
                                    <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-1">{texts.perKg}</span>
                                  )}
                                </span>
                              </div>

                              {/* Barcode */}
                              {product.barcode && (
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-slate-500 dark:text-slate-400">
                                    <code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-700">
                                      {product.barcode}
                                    </code>
                                  </span>
                                </div>
                              )}

                              {/* Footer: Stock and Expiry */}
                              <div className="pt-2 border-t border-slate-100 dark:border-slate-700 flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                                <span className={`font-medium ${
                                  isLowStock(product, settings.minStockThreshold ?? 5)
                                  ? 'text-orange-600 dark:text-orange-400' 
                                  : 'text-slate-600 dark:text-slate-400'
                              }`}>
                                {texts.stock}: {isWeightProduct(product)
                                  ? formatWeightStock(product.quantity, settings.language)
                                  : product.quantity}
                                {isWeightProduct(product) && (
                                  <span className="ml-1 text-[10px] uppercase">{texts.weightProduct}</span>
                                )}
                              </span>
                            {product.expiryDate && (
                                  <div className="flex items-center gap-1.5">
                                    <Calendar className="w-3.5 h-3.5" />
                                    <span>{texts.expires}: {formatDate(product.expiryDate)}</span>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Image on the right */}
                            {product.image && (
                              <div className="flex-shrink-0">
                                <img
                                  src={product.image}
                                  alt={product.name}
                                  className="w-24 h-24 object-cover rounded-lg shadow-sm"
                                  onError={(e: React.SyntheticEvent<HTMLImageElement, Event>) => {
                                    e.currentTarget.style.display = 'none';
                                  }}
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-8">
                      <ShoppingCart className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                      <p className="text-slate-500 dark:text-slate-400">
                        {searchTerm ? texts.noProductsFound : texts.noProductsInStock}
                      </p>
                    </div>
                  )}
                </div>
                {errors.cart && <p className="text-red-500 text-sm">{errors.cart}</p>}
              </div>
            </CardContent>
          </Card>
        </div>

          {/* Cart Section - 2 parts */}
          <div className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600">
                    <ShoppingCart className="w-5 h-5 text-white" />
                </div>
                  <span className="text-2xl">{texts.cart}</span>
                  <Badge variant="secondary" className="ml-2 text-lg">
                    {cart.length} {texts.items}
                  </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-6">
                {/* Cart Items */}
                  <div className="space-y-2">
                  {cart.map((item) => (
                      <div 
                        key={item.product.id} 
                        className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-200 dark:hover:border-blue-800 transition-colors duration-150"
                      >
                        <div className="p-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1">
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex items-start gap-3">
                                  {item.product.image && (
                                    <img
                                      src={item.product.image}
                                      alt={item.product.name}
                                      className="w-12 h-12 object-cover rounded-lg shadow-sm"
                                      onError={(e: React.SyntheticEvent<HTMLImageElement, Event>) => {
                                        e.currentTarget.style.display = 'none';
                                      }}
                                    />
                                  )}
                                <div>
                                  <h3 className="font-medium text-slate-800 dark:text-slate-200">
                          {item.product.name}
                                  </h3>
                                  <div className="flex items-center gap-2 mt-1">
                                    <span className="text-xs text-slate-500 dark:text-slate-400">
                                      {item.product.category}
                                    </span>
                                    {item.product.barcode && (
                                      <code className="text-xs bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded">
                                        {item.product.barcode}
                                      </code>
                                    )}
                                    </div>
                                  </div>
                                </div>
                        <Button
                          onClick={() => removeFromCart(item.product.id)}
                          variant="ghost"
                          size="sm"
                                  className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 -mt-1 -mr-2 h-7 w-7"
                        >
                                  <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                              
                              <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                                {isWeightProduct(item.product) ? (
                                  <div className="flex items-center gap-2 flex-1 mr-3">
                                    <Label className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                      {texts.weightGrams}
                                    </Label>
                                    <Input
                                      type="number"
                                      min="1"
                                      step="1"
                                      max={item.product.quantity}
                                      value={(item.weightGrams ?? 0).toString()}
                                      onChange={(e) => {
                                        const val = parseInt(e.target.value, 10);
                                        if (!isNaN(val)) {
                                          updateCartWeight(item.product.id, val);
                                        }
                                      }}
                                      className="h-8"
                                    />
                                  </div>
                                ) : (
                                <div className="flex items-center">
                                  <button
                                    onClick={() => handleQuantityChange(item.product.id, false)}
                                    className="w-8 h-8 flex items-center justify-center text-slate-600 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 rounded-l-md border border-slate-200 dark:border-slate-600"
                                    title={`Decrease quantity of ${item.product.name}`}
                                    aria-label={`Decrease quantity of ${item.product.name}`}
                                  >
                                    <Minus className="w-4 h-4" />
                                  </button>
                                  <input
                                    type="number"
                                    min="1"
                                    max={item.product.quantity.toString()}
                                    value={item.quantity.toString()}
                                    onChange={(e) => {
                                      const val = parseInt(e.target.value);
                                      if (!isNaN(val)) {
                                        handleQuantityChange(item.product.id, val);
                                      }
                                    }}
                                    onWheel={(e) => e.currentTarget.blur()}
                                    onKeyDown={(e) => {
                                      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                                        e.preventDefault();
                                      }
                                    }}
                                    className="w-12 h-8 text-center border-y border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                                    title={`Quantity of ${item.product.name}`}
                                    aria-label={`Quantity of ${item.product.name}`}
                                  />
                                  <button
                                    onClick={() => handleQuantityChange(item.product.id, true)}
                                    className={`w-8 h-8 flex items-center justify-center text-white bg-gradient-to-r from-[#0d263e] to-[#123458] hover:opacity-90 rounded-r-md border border-slate-200 dark:border-slate-600 ${
                                      item.quantity >= item.product.quantity ? 'opacity-50 cursor-not-allowed' : ''
                                    }`}
                                    disabled={item.quantity >= item.product.quantity}
                                    title={`Increase quantity of ${item.product.name}`}
                                    aria-label={`Increase quantity of ${item.product.name}`}
                                  >
                                    <Plus className="w-4 h-4" />
                                  </button>
                                </div>
                                )}
                                <div className="text-right">
                                  <div className="font-medium text-slate-800 dark:text-slate-200">
                                    ${getCartLineTotal(item).toFixed(2)}
                                  </div>
                                  <div className="text-xs text-slate-500 dark:text-slate-400">
                                    (${item.product.sellingPrice.toFixed(2)} {isWeightProduct(item.product) ? texts.perKg : texts.each})
                                  </div>
                                </div>
                              </div>
                              
                              {quantityErrors[item.product.id] && (
                                <p className="text-red-500 text-xs mt-1.5">
                                  {quantityErrors[item.product.id]}
                                </p>
                              )}
                      </div>
                </div>
                        </div>
                      </div>
                    ))}

                {cart.length === 0 && (
                      <div className="text-center py-8 px-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-dashed border-slate-200 dark:border-slate-700">
                        <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-3">
                          <ShoppingCart className="w-6 h-6 text-slate-400" />
                        </div>
                        <p className="text-slate-500 dark:text-slate-400">
                          {texts.emptyCart}
                    </p>
                  </div>
                )}
                  </div>

                  {/* Payment Section */}
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-4 space-y-4">
                    {/* Pay by Debt Option */}
                    <div className="bg-gradient-to-r from-slate-50 to-blue-50 dark:from-slate-800/50 dark:to-blue-900/20 rounded-xl p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <Button
                            type="button"
                            variant={isCredit ? "outline" : "default"}
                            className={`h-auto py-2 px-3 ${
                              isCredit 
                                ? 'border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400'
                                : 'bg-blue-500 hover:bg-blue-600 text-white'
                            }`}
                            onClick={() => {
                              setIsCredit(!isCredit);
                              if (isCredit) {
                                setDebtorName('');
                                setPaidAmount('');
                                setErrors({ ...errors, debtorName: '', paidAmount: '' });
                              }
                            }}
                          >
                            {isCredit ? (
                              <>
                                <CreditCard className="w-4 h-4 mr-2" />
                                {texts.debtPayment}
                              </>
                            ) : (
                              <>
                                <Banknote className="w-4 h-4 mr-2" />
                                {texts.debtPayment}
                              </>
                            )}
                          </Button>
                        </div>
                        {isCredit && (
                          <Badge variant="outline" className="text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800">
                            {texts.creditSale}
                          </Badge>
                        )}
                      </div>

                      {isCredit && (
                        <div className="space-y-3 bg-white dark:bg-slate-800 rounded-lg p-3 border border-slate-200 dark:border-slate-700">
                          <div>
                            <Label className="text-sm font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2">
                              <User className="w-4 h-4" />
                              {texts.customerNameLabel}
                            </Label>
                            <Input
                              value={debtorName}
                              onChange={(e) => {
                                setDebtorName(e.target.value);
                                setErrors({ ...errors, debtorName: '' });
                              }}
                              placeholder={texts.enterCustomerName}
                              className={`mt-1 ${errors.debtorName ? 'border-red-500 dark:border-red-500' : ''}`}
                            />
                            {errors.debtorName && (
                              <p className="text-red-500 text-xs mt-1">{errors.debtorName}</p>
                            )}
                          </div>
                          <div>
                            <Label className="text-sm font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2">
                              <DollarSign className="w-4 h-4" />
                              {texts.initialPayment}
                            </Label>
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              max={calculateTotal()}
                              value={paidAmount}
                              onChange={(e) => {
                                setPaidAmount(e.target.value);
                                setErrors({ ...errors, paidAmount: '' });
                              }}
                              placeholder={texts.enterInitialPayment}
                              className={`mt-1 ${errors.paidAmount ? 'border-red-500 dark:border-red-500' : ''}`}
                            />
                            {errors.paidAmount && (
                              <p className="text-red-500 text-xs mt-1">{errors.paidAmount}</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Total Section */}
                  <div className="bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-800/50 dark:to-blue-900/20 rounded-lg p-4">
                    {/* Items Summary */}
                    {cart.length > 0 && (
                      <div className="mb-3 space-y-2 border-b border-slate-200 dark:border-slate-700 pb-3">
                        {cart.map((item) => (
                          <div key={item.product.id} className="flex justify-between items-center text-sm">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-slate-800 dark:text-slate-200">
                                {item.product.name}
                              </span>
                              <span className="text-slate-500 dark:text-slate-400">
                                {isWeightProduct(item.product)
                                  ? formatWeightStock(item.weightGrams ?? 0, settings.language)
                                  : `x${item.quantity}`}
                              </span>
                            </div>
                            <div className="text-right">
                              <div className="font-medium text-slate-800 dark:text-slate-200">
                                ${getCartLineTotal(item).toFixed(2)}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                (${item.product.sellingPrice.toFixed(2)} {isWeightProduct(item.product) ? texts.perKg : texts.each})
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Total Amount */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-lg font-bold">
                        <span>{texts.totalAmount}:</span>
                        <span>${calculateTotal().toFixed(2)}</span>
                      </div>
                  </div>

                    {/* Credit Sale Details */}
                  {isCredit && (
                      <div className="space-y-1.5 border-t border-slate-200 dark:border-slate-700 mt-3 pt-3">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-slate-600 dark:text-slate-400">{texts.initialPaymentLabel}:</span>
                          <span className="text-base font-semibold text-green-600 dark:text-green-400">
                          ${(parseFloat(paidAmount) || 0).toFixed(2)}
                        </span>
                      </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-slate-600 dark:text-slate-400">{texts.remainingDebt}:</span>
                          <span className="text-base font-semibold text-red-600 dark:text-red-400">
                          ${(calculateTotal() - (parseFloat(paidAmount) || 0)).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Complete Sale Button */}
                  <div className="mt-4">
                <Button
                  onClick={handleSale}
                    className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white py-4 rounded-lg text-base font-semibold shadow-md hover:shadow-lg transition-all duration-200"
                  disabled={cart.length === 0 || (isCredit && !debtorName.trim()) || isProcessing}
                >
                  {isProcessing ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Processing...
                    </div>
                  ) : (
                    <>
                        <DollarSign className="w-4 h-4 mr-2" />
                        {texts.completeSale}
                    </>
                  )}
                </Button>
                  </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Sales */}
      <Card className="shadow-lg">
        <CardHeader className="bg-gradient-to-r from-slate-50 to-blue-50 dark:from-slate-800 dark:to-slate-700">
          <div className="flex items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-3">
            <Package className="w-5 h-5" />
              {texts.recentSales}
          </CardTitle>
          </div>
          <p className="text-slate-600 dark:text-slate-400">{sales.length} {texts.salesProcessed}</p>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-700">
                <tr>
                  <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.tableProducts}</th>
                  <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.tableTotal}</th>
                  <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.tableType}</th>
                  <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.tableCustomer}</th>
                  <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.tableDatetime}</th>
                  <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.tableActions}</th>
                </tr>
              </thead>
              <tbody>
                {sales
                  .slice()
                  .reverse()
                  .slice((currentSalesPage - 1) * salesPerPage, currentSalesPage * salesPerPage)
                  .map((sale, index) => {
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
                      <td className="p-4">
                        <div className="space-y-1">
                          {sale.items.map((item, index) => (
                              <div key={index} className="text-sm flex items-center gap-2">
                              <span className="font-medium text-slate-800 dark:text-slate-200">
                                {formatSaleItemQuantity(item, settings.language)}
                              </span>
                                <span className="text-slate-600 dark:text-slate-400">{item.productName}</span>
                                {sale.items.length > 1 && (
                                  <span className="text-xs text-slate-500 dark:text-slate-400">
                                    (${getSaleItemRevenue(item).toFixed(2)}
                                    {` - ${item.price.toFixed(2)} ${item.saleType === 'weight' ? texts.perKg : texts.each}`})
                                  </span>
                                )}
                                {sale.isRefund && (
                                  <Badge className="bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 border-red-200 dark:border-red-800">
                                    {texts.refund}
                                  </Badge>
                                )}
                                {item.isReplacement && (
                                  <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 border-purple-200 dark:border-purple-800">
                                    {texts.replacement}
                                  </Badge>
                                )}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          ${sale.total.toFixed(2)}
                        </span>
                      </td>
                      <td className="p-4">
                        <Badge variant={sale.isCredit ? 'secondary' : 'default'}>
                            {sale.isCredit ? texts.deptSale : texts.cashSale}
                        </Badge>
                      </td>
                      <td className="p-4 text-slate-600 dark:text-slate-400">
                        {sale.debtorName || '-'}
                      </td>
                      <td className="p-4 text-slate-600 dark:text-slate-400">
                        <div>
                          <div>{datetime.date}</div>
                          <div className="text-sm text-slate-500 dark:text-slate-400">
                            {datetime.time}
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handlePrintInvoice(sale)}
                          className="text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                        >
                          <Printer className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            
            {/* Table Footer with Pagination */}
            <div className="flex items-center justify-between px-4 py-4 border-t border-slate-200 dark:border-slate-700">
              <div className="text-sm text-slate-600 dark:text-slate-400">
                {texts.showing} {((currentSalesPage - 1) * salesPerPage) + 1} {texts.to} {Math.min(currentSalesPage * salesPerPage, sales.length)} {texts.of} {sales.length} {texts.results}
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
                  let end = Math.min(Math.ceil(sales.length / salesPerPage), start + maxVisible - 1);
                  
                  // Adjust start if we're near the end
                  if (end === Math.ceil(sales.length / salesPerPage)) {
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
                  if (end < Math.ceil(sales.length / salesPerPage)) {
                    if (end < Math.ceil(sales.length / salesPerPage) - 1) {
                      pages.push(
                        <span key="end-ellipsis" className="px-2 text-slate-400">...</span>
                      );
                    }
                    pages.push(
                      <Button
                        key={Math.ceil(sales.length / salesPerPage)}
                        variant={currentSalesPage === Math.ceil(sales.length / salesPerPage) ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentSalesPage(Math.ceil(sales.length / salesPerPage))}
                        className={`w-9 ${currentSalesPage === Math.ceil(sales.length / salesPerPage) ? 'bg-blue-600 text-white' : ''}`}
                      >
                        {Math.ceil(sales.length / salesPerPage)}
                      </Button>
                    );
                  }

                  return pages;
                })()}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentSalesPage(prev => Math.min(Math.ceil(sales.length / salesPerPage), prev + 1))}
                  disabled={currentSalesPage === Math.ceil(sales.length / salesPerPage)}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentSalesPage(Math.ceil(sales.length / salesPerPage))}
                  disabled={currentSalesPage === Math.ceil(sales.length / salesPerPage)}
                  className="hidden sm:flex"
                >
                  <ChevronRight className="w-4 h-4" />
                  <ChevronRight className="w-4 h-4 -ml-2" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

        {/* Error Alert Dialog */}
        <AlertDialog open={showErrorAlert} onOpenChange={setShowErrorAlert}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{errorTitle}</AlertDialogTitle>
              <AlertDialogDescription>{errorMessage}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogAction onClick={() => setShowErrorAlert(false)}>
                {errorTexts.ok}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Print Dialog */}
        <AlertDialog 
          open={selectedSaleForPrint !== null} 
          onOpenChange={(open) => !open && setSelectedSaleForPrint(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{texts.printInvoice}</AlertDialogTitle>
              <AlertDialogDescription>
                {texts.printInvoiceQuestion}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setSelectedSaleForPrint(null)}>
                {texts.cancel}
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (selectedSaleForPrint) {
                    printInvoice(selectedSaleForPrint);
                  }
                  setSelectedSaleForPrint(null);
                }}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Printer className="w-4 h-4 mr-2" />
                {texts.printInvoice}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Sale Completion Dialog */}
        <AlertDialog 
          open={showPrintDialog && lastSale !== null} 
          onOpenChange={setShowPrintDialog}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{texts.saleCompleted}</AlertDialogTitle>
              <AlertDialogDescription>
                {texts.printInvoiceQuestion}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setShowPrintDialog(false)}>
                {texts.skipPrinting}
              </AlertDialogCancel>
              <AlertDialogAction
                  onClick={() => {
                  if (lastSale) {
                    printInvoice(lastSale);
                  }
                    setShowPrintDialog(false);
                  }}
                className="bg-blue-600 hover:bg-blue-700"
                >
                  <Printer className="w-4 h-4 mr-2" />
                  {texts.printInvoice}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
};

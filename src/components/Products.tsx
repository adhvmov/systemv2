import { useState } from 'react';
import { Search, Plus, Package, Edit, Trash2, Upload, Filter, Eye, AlertTriangle, Clock, Camera, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { BarcodeInput } from '@/components/BarcodeInput';
import { formatDate } from '@/lib/utils';
import { Product, SaleType } from '@/types';
import {
  formatPriceLabel,
  formatStockLabel,
  formatWeightStock,
  getInventoryValue,
  getProfitMargin,
  getUnitProfit,
  isLowStock,
  isWeightProduct,
  parseStockInput,
  stockToFormValue,
} from '@/lib/weightUtils';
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
} from '@/components/ui/alert-dialog';

export const Products = () => {
  const [products, setProducts] = useLocalStorage<Product[]>('products', []);
  const [settings] = useLocalStorage('settings', { language: 'en', minStockThreshold: 5 });
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    purchasePrice: '',
    sellingPrice: '',
    expiryDate: '',
    image: '',
    quantity: '',
    barcode: '',
    saleType: 'unit' as SaleType,
  });

  const [isScanning, setIsScanning] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = 20;

  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [alertTitle, setAlertTitle] = useState('');

  const uniqueCategories = Array.from(new Set(products.map(p => p.category).filter(Boolean)));

  // Translations
  const texts = {
    title: settings.language === 'ar' ? 'المنتجات' : 'Product Inventory',
    subtitle: settings.language === 'ar' ? 'إدارة منتجاتك بكفاءة مع احصائيات متقدمة' : 'Manage your products efficiently with advanced insights',
    inStock: settings.language === 'ar' ? 'متوفر في المخزون' : 'In Stock',
    lowStock: settings.language === 'ar' ? 'مخزون منخفض' : 'Low Stock',
    outOfStock: settings.language === 'ar' ? 'نفذ من المخزون' : 'Out of Stock',
    expired: settings.language === 'ar' ? 'منتهي الصلاحية' : 'Expired',
    expiringSoon: settings.language === 'ar' ? 'ينتهي قريباً' : 'Expiring Soon',
    addNewProduct: settings.language === 'ar' ? 'إضافة منتج جديد' : 'Add New Product',
    editProduct: settings.language === 'ar' ? 'تعديل المنتج' : 'Edit Product',
    enterProductDetails: settings.language === 'ar' ? 'أدخل تفاصيل المنتج للإضافة إلى المخزون' : 'Enter product details to add to inventory',
    updateProductInfo: settings.language === 'ar' ? 'تحديث معلومات المنتج' : 'Update product information',
    productName: settings.language === 'ar' ? 'اسم المنتج' : 'Product Name',
    enterProductName: settings.language === 'ar' ? 'أدخل اسم المنتج' : 'Enter product name',
    category: settings.language === 'ar' ? 'الفئة' : 'Category',
    categoryPlaceholder: settings.language === 'ar' ? 'مثال: إلكترونيات، ملابس، طعام' : 'e.g., Electronics, Clothing, Food',
    description: settings.language === 'ar' ? 'الوصف' : 'Description',
    describeProduct: settings.language === 'ar' ? 'اوصف منتجك...' : 'Describe your product...',
    purchasePrice: settings.language === 'ar' ? 'سعر الشراء' : 'Purchase Price',
    sellingPrice: settings.language === 'ar' ? 'سعر البيع' : 'Selling Price',
    quantity: settings.language === 'ar' ? 'الكمية' : 'Quantity',
    expiryDate: settings.language === 'ar' ? 'تاريخ انتهاء الصلاحية' : 'Expiry Date',
    productImage: settings.language === 'ar' ? 'صورة المنتج' : 'Product Image',
    uploadImage: settings.language === 'ar' ? 'رفع صورة' : 'Upload Image',
    or: settings.language === 'ar' ? 'أو' : 'or',
    productBarcode: settings.language === 'ar' ? 'الباركود' : 'Product Barcode',
    scanBarcode: settings.language === 'ar' ? 'مسح أو إدخال الباركود' : 'Scan or enter barcode',
    addProduct: settings.language === 'ar' ? 'إضافة منتج' : 'Add Product',
    cancel: settings.language === 'ar' ? 'إلغاء' : 'Cancel',
    willExpireOn: settings.language === 'ar' ? 'سينتهي في:' : 'Will expire on:',
    allCategories: settings.language === 'ar' ? 'جميع الفئات' : 'All Categories',
    searchPlaceholder: settings.language === 'ar' ? 'البحث بالاسم أو الوصف أو الباركود...' : 'Search by name, description, or barcode...',
    stockStatusInStock: settings.language === 'ar' ? 'متوفر' : 'In Stock',
    stockStatusLowStock: settings.language === 'ar' ? 'مخزون منخفض' : 'Low Stock',
    stockStatusOutOfStock: settings.language === 'ar' ? 'نفذ' : 'Out of Stock',
    expiryStatusExpired: settings.language === 'ar' ? 'منتهي' : 'Expired',
    expiryStatusExpiresSoon: settings.language === 'ar' ? 'ينتهي قريباً' : 'Expires Soon',
    expiryStatusFresh: settings.language === 'ar' ? 'جديد' : 'Fresh',
    expiryStatusNoExpiry: settings.language === 'ar' ? 'لا تاريخ انتهاء' : 'No expiry',
    showingResults: settings.language === 'ar' ? 'عرض' : 'Showing',
    ofResults: settings.language === 'ar' ? 'من' : 'of',
    results: settings.language === 'ar' ? 'نتيجة' : 'results',
    margin: settings.language === 'ar' ? 'هامش الربح' : 'margin',
    expiresPrefix: settings.language === 'ar' ? 'ينتهي في:' : 'Expires:',
    productsFound: settings.language === 'ar' ? 'منتج موجود' : 'products found',
    totalValue: settings.language === 'ar' ? 'القيمة الإجمالية:' : 'Total Value:',
    profitMargin: settings.language === 'ar' ? 'هامش الربح' : 'Profit Margin',
    tableProduct: settings.language === 'ar' ? 'المنتج' : 'Product',
    tableCategory: settings.language === 'ar' ? 'الفئة' : 'Category',
    tableBarcode: settings.language === 'ar' ? 'الباركود' : 'Barcode',
    tableStock: settings.language === 'ar' ? 'المخزون' : 'Stock',
    tableExpiryStatus: settings.language === 'ar' ? 'حالة الصلاحية' : 'Expiry Status',
    tableActions: settings.language === 'ar' ? 'الإجراءات' : 'Actions',
    tablePurchasePrice: settings.language === 'ar' ? 'سعر الشراء' : 'Purchase Price',
    tableSellingPrice: settings.language === 'ar' ? 'سعر البيع' : 'Selling Price',
    tableProfitMargin: settings.language === 'ar' ? 'هامش الربح' : 'Profit Margin',
    saleType: settings.language === 'ar' ? 'طريقة البيع' : 'Sale Method',
    saleByUnit: settings.language === 'ar' ? 'بالقطعة' : 'By Unit (count)',
    saleByWeight: settings.language === 'ar' ? 'بالوزن (جرام/كجم)' : 'By Weight (grams/kg)',
    perKg: settings.language === 'ar' ? 'لكل كجم' : 'per kg',
    stockKg: settings.language === 'ar' ? 'المخزون (كجم)' : 'Stock (kg)',
    weightBadge: settings.language === 'ar' ? 'بالوزن' : 'Weight',
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      category: '',
      purchasePrice: '',
      sellingPrice: '',
      expiryDate: '',
      image: '',
      quantity: '',
      barcode: '',
      saleType: 'unit',
    });
    setEditingProduct(null);
    setShowForm(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const productData: Product = {
      id: editingProduct?.id || Date.now().toString(),
      name: formData.name,
      description: formData.description,
      category: formData.category,
      purchasePrice: parseFloat(formData.purchasePrice),
      sellingPrice: parseFloat(formData.sellingPrice),
      expiryDate: formData.expiryDate,
      image: formData.image,
      quantity: parseStockInput(formData.saleType, formData.quantity),
      barcode: formData.barcode,
      saleType: formData.saleType,
    };

    if (editingProduct) {
      setProducts(products.map(p => p.id === editingProduct.id ? productData : p));
    } else {
      setProducts([...products, productData]);
    }

    resetForm();
  };

  const handleEdit = (product: Product) => {
    setFormData({
      name: product.name,
      description: product.description,
      category: product.category,
      purchasePrice: product.purchasePrice.toString(),
      sellingPrice: product.sellingPrice.toString(),
      expiryDate: product.expiryDate,
      image: product.image,
      quantity: stockToFormValue(product),
      barcode: product.barcode || '',
      saleType: product.saleType ?? 'unit',
    });
    setEditingProduct(product);
    setShowForm(true);
  };

  const handleDelete = (product: Product) => {
    setProductToDelete(product);
  };

  const confirmDelete = () => {
    if (productToDelete) {
      setProducts(products.filter(p => p.id !== productToDelete.id));
      setProductToDelete(null);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setFormData({ ...formData, image: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const formatExpiryDate = (dateString: string) => {
    return formatDate(dateString);
  };

  const getExpiryStatus = (expiryDate: string) => {
    if (!expiryDate) return { 
      status: texts.expiryStatusNoExpiry, 
      color: 'bg-slate-100/80 text-slate-700 dark:bg-slate-900/20 dark:text-slate-300', 
      isExpired: false,
      isExpiring: false,
      formattedDate: ''
    };
    
    const expiry = new Date(expiryDate);
    const today = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(today.getDate() + 30);
    
    today.setHours(0, 0, 0, 0);
    expiry.setHours(0, 0, 0, 0);
    
    const formattedDate = formatDate(expiryDate);
    
    if (expiry <= today) {
      return { 
        status: texts.expiryStatusExpired, 
        color: 'bg-red-200/80 text-red-900 dark:bg-red-900/30 dark:text-red-200', 
        isExpired: true,
        isExpiring: false,
        formattedDate
      };
    } else if (expiry < thirtyDaysFromNow) {
      return { 
        status: texts.expiryStatusExpiresSoon, 
        color: 'bg-orange-200/80 text-orange-900 dark:bg-orange-900/30 dark:text-orange-300', 
        isExpired: false,
        isExpiring: true,
        formattedDate
      };
    } else {
      return { 
        status: texts.expiryStatusFresh, 
        color: 'bg-green-100/90 text-green-800 dark:bg-green-900/30 dark:text-green-300', 
        isExpired: false,
        isExpiring: false,
        formattedDate
      };
    }
  };

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (product.barcode && product.barcode.includes(searchTerm));
    const matchesCategory = categoryFilter === 'all' || product.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const getStockStatus = (product: Product) => {
    if (product.quantity === 0) {
      return { status: texts.stockStatusOutOfStock, color: 'bg-red-100/80 text-red-700 dark:bg-red-900/20 dark:text-red-300' };
    }
    if (isLowStock(product, settings.minStockThreshold ?? 5)) {
      return { status: texts.stockStatusLowStock, color: 'bg-orange-100/80 text-orange-700 dark:bg-orange-900/20 dark:text-orange-300' };
    }
    return { status: texts.stockStatusInStock, color: 'bg-green-100/80 text-green-700 dark:bg-green-900/20 dark:text-green-300' };
  };

  const calculateProfit = (product: Product) => {
    if (!product.purchasePrice || !product.sellingPrice) {
      return { profit: 0, margin: '0.0' };
    }

    const profit = getUnitProfit(product);
    const margin = getProfitMargin(product).toFixed(1);
    return { profit, margin };
  };

  const expiredProducts = products.filter(p => p.expiryDate && getExpiryStatus(p.expiryDate).isExpired);
  const expiringSoonProducts = products.filter(p => {
    if (!p.expiryDate) return false;
    const status = getExpiryStatus(p.expiryDate);
    return status.status === 'Expires Soon';
  });

  const showError = (title: string, message: string) => {
    setAlertTitle(title);
    setAlertMessage(message);
    setShowAlert(true);
  };

  const handleScanBarcode = async () => {
    try {
      setIsScanning(true);
      
      if ('BarcodeDetector' in window) {
        const barcodeDetector = new (window as any).BarcodeDetector();
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'environment' } 
        });
        
        const video = document.createElement('video');
        video.srcObject = stream;
        video.play();
        
        const overlay = document.createElement('div');
        overlay.style.cssText = `
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0,0,0,0.8);
          z-index: 9999;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: white;
        `;
        
        const videoContainer = document.createElement('div');
        videoContainer.style.cssText = `
          width: 300px;
          height: 200px;
          border: 2px solid white;
          border-radius: 10px;
          overflow: hidden;
        `;
        
        video.style.cssText = `
          width: 100%;
          height: 100%;
          object-fit: cover;
        `;
        
        const instructions = document.createElement('p');
        instructions.textContent = 'Point camera at barcode. Tap to cancel.';
        instructions.style.cssText = 'margin-top: 20px; text-align: center;';
        
        videoContainer.appendChild(video);
        overlay.appendChild(videoContainer);
        overlay.appendChild(instructions);
        document.body.appendChild(overlay);
        
        overlay.onclick = () => {
          stream.getTracks().forEach(track => track.stop());
          document.body.removeChild(overlay);
          setIsScanning(false);
        };
        
        const scanInterval = setInterval(async () => {
          try {
            const barcodes = await barcodeDetector.detect(video);
            if (barcodes.length > 0) {
              const barcode = barcodes[0].rawValue;
              setSearchTerm(barcode);
              clearInterval(scanInterval);
              stream.getTracks().forEach(track => track.stop());
              document.body.removeChild(overlay);
              setIsScanning(false);
            }
          } catch (error) {
            console.error('Barcode detection error:', error);
          }
        }, 500);
        
      } else {
        showError('Browser Not Supported', 'Camera scanning is not supported in your browser.');
      }
    } catch (error) {
      console.error('Camera access error:', error);
      showError('Camera Error', 'Camera access denied or not available');
    } finally {
      setIsScanning(false);
    }
  };

  // Calculate pagination
  const totalPages = Math.ceil(filteredProducts.length / productsPerPage);
  const paginatedProducts = [...filteredProducts]
    .reverse() // Reverse the array to show latest products first
    .slice(
    (currentPage - 1) * productsPerPage,
    currentPage * productsPerPage
  );

  return (
    <>
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Enhanced Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl rounded-3xl p-8 shadow-xl border border-white/20">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent mb-2">
              {texts.title}
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-lg">
              {texts.subtitle}
            </p>
            <div className="flex items-center gap-6 mt-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="text-slate-600 dark:text-slate-400">
                  {products.filter(p => p.quantity > 5).length} {texts.inStock}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                <span className="text-slate-600 dark:text-slate-400">
                  {products.filter(p => p.quantity <= 5 && p.quantity > 0).length} {texts.lowStock}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                <span className="text-slate-600 dark:text-slate-400">
                  {products.filter(p => p.quantity === 0).length} {texts.outOfStock}
                </span>
              </div>
              {expiredProducts.length > 0 && (
                <div className="flex items-center gap-2">
                  <Clock className="w-3 h-3 text-red-500" />
                  <span className="text-red-600 dark:text-red-400 font-medium">
                    {expiredProducts.length} {texts.expired}
                  </span>
                </div>
              )}
              {expiringSoonProducts.length > 0 && (
                <div className="flex items-center gap-2">
                  <Clock className="w-3 h-3 text-orange-500" />
                  <span className="text-orange-600 dark:text-orange-400 font-medium">
                    {expiringSoonProducts.length} {texts.expiringSoon}
                  </span>
                </div>
              )}
            </div>
          </div>
          <Button 
            onClick={() => setShowForm(true)}
            className="bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-600 hover:from-blue-600 hover:via-purple-600 hover:to-indigo-700 text-white shadow-2xl hover:shadow-3xl transition-all duration-300 px-10 py-4 rounded-2xl text-lg font-semibold group"
          >
            <Plus className="w-6 h-6 mr-3 group-hover:rotate-90 transition-transform duration-300" />
            {texts.addNewProduct}
          </Button>
        </div>

        {/* Enhanced Search and Controls */}
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-3xl p-8 shadow-xl border border-white/20">
          <div className="flex flex-col lg:flex-row gap-6 items-center">
            <div className="flex-1 relative group">
              <Search className="w-6 h-6 absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
              <Input
                placeholder={texts.searchPlaceholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-14 pr-14 h-14 border-0 bg-slate-100/60 dark:bg-slate-700/60 rounded-2xl text-lg focus:ring-2 focus:ring-blue-500/30 shadow-inner"
              />
              <Button
                onClick={handleScanBarcode}
                disabled={isScanning}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 h-10 w-10 p-0 bg-blue-500 hover:bg-blue-600 text-white rounded-xl"
              >
                <Camera className="w-5 h-5" />
              </Button>
            </div>
            
            <div className="relative">
              <Filter className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="pl-12 pr-8 py-4 border-0 bg-slate-100/60 dark:bg-slate-700/60 rounded-2xl text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/30 appearance-none cursor-pointer min-w-48 shadow-inner"
                aria-label="Category filter"
              >
                <option value="all">{texts.allCategories}</option>
                {uniqueCategories.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Enhanced Add/Edit Product Form */}
        {showForm && (
          <div className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl rounded-3xl p-10 shadow-2xl border border-white/20">
            <div className="flex items-center gap-4 mb-10">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-600 rounded-3xl flex items-center justify-center shadow-xl">
                <Package className="w-8 h-8 text-white" />
              </div>
              <div>
                <h3 className="text-3xl font-bold text-slate-800 dark:text-slate-200">
                  {editingProduct ? texts.editProduct : texts.addNewProduct}
                </h3>
                <p className="text-slate-600 dark:text-slate-400 mt-1">
                  {editingProduct ? texts.updateProductInfo : texts.enterProductDetails}
                </p>
              </div>
            </div>
            
            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div>
                  <Label className="text-slate-700 dark:text-slate-300 font-semibold text-lg flex items-center gap-2">
                    <Package className="w-4 h-4" />
                    {texts.productName}
                  </Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="mt-3 h-14 border-0 bg-slate-100/60 dark:bg-slate-700/60 rounded-2xl text-lg shadow-inner focus:ring-2 focus:ring-blue-500/30"
                    placeholder={texts.enterProductName}
                  />
                </div>
                
                <div>
                  <Label className="text-slate-700 dark:text-slate-300 font-semibold text-lg">{texts.category}</Label>
                  <Input
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    required
                    className="mt-3 h-14 border-0 bg-slate-100/60 dark:bg-slate-700/60 rounded-2xl text-lg shadow-inner focus:ring-2 focus:ring-blue-500/30"
                    placeholder={texts.categoryPlaceholder}
                  />
                </div>

                <div>
                  <Label className="text-slate-700 dark:text-slate-300 font-semibold text-lg">{texts.description}</Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={4}
                    className="mt-3 border-0 bg-slate-100/60 dark:bg-slate-700/60 rounded-2xl text-lg resize-none shadow-inner focus:ring-2 focus:ring-blue-500/30"
                    placeholder={texts.describeProduct}
                  />
                </div>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-slate-700 dark:text-slate-300 font-semibold text-lg">
                      {formatPriceLabel(formData.saleType, texts.purchasePrice, settings.language)}
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.purchasePrice}
                      onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
                      required
                      className="mt-3 h-14 border-0 bg-slate-100/60 dark:bg-slate-700/60 rounded-2xl text-lg shadow-inner focus:ring-2 focus:ring-blue-500/30"
                      placeholder="$0.00"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-700 dark:text-slate-300 font-semibold text-lg">
                      {formatPriceLabel(formData.saleType, texts.sellingPrice, settings.language)}
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.sellingPrice}
                      onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                      required
                      className="mt-3 h-14 border-0 bg-slate-100/60 dark:bg-slate-700/60 rounded-2xl text-lg shadow-inner focus:ring-2 focus:ring-blue-500/30"
                      placeholder="$0.00"
                    />
                  </div>
                </div>

                <div>
                  <Label className="text-slate-700 dark:text-slate-300 font-semibold text-lg">{texts.saleType}</Label>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <Button
                      type="button"
                      variant={formData.saleType === 'unit' ? 'default' : 'outline'}
                      className="h-12"
                      onClick={() => setFormData({ ...formData, saleType: 'unit' })}
                    >
                      {texts.saleByUnit}
                    </Button>
                    <Button
                      type="button"
                      variant={formData.saleType === 'weight' ? 'default' : 'outline'}
                      className="h-12"
                      onClick={() => setFormData({ ...formData, saleType: 'weight' })}
                    >
                      {texts.saleByWeight}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-slate-700 dark:text-slate-300 font-semibold text-lg">
                      {formatStockLabel(formData.saleType, texts.quantity, settings.language)}
                    </Label>
                    <Input
                      type="number"
                      step={formData.saleType === 'weight' ? '0.001' : '1'}
                      min="0"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                      required
                      className="mt-3 h-14 border-0 bg-slate-100/60 dark:bg-slate-700/60 rounded-2xl text-lg shadow-inner focus:ring-2 focus:ring-blue-500/30"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-700 dark:text-slate-300 font-semibold text-lg">{texts.expiryDate}</Label>
                    <Input
                      type="date"
                      value={formData.expiryDate}
                      onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                      className="mt-3 h-14 border-0 bg-slate-100/60 dark:bg-slate-700/60 rounded-2xl text-lg shadow-inner focus:ring-2 focus:ring-blue-500/30"
                      min={new Date().toISOString().split('T')[0]}
                    />
                    {formData.expiryDate && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {texts.willExpireOn} {formatDate(new Date(formData.expiryDate))}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <Label className="text-slate-700 dark:text-slate-300 font-semibold text-lg">{texts.productImage}</Label>
                  <div className="mt-3 space-y-4">
                    <Input
                      type="url"
                      value={formData.image}
                      onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                      placeholder="https://example.com/image.jpg"
                      className="h-14 border-0 bg-slate-100/60 dark:bg-slate-700/60 rounded-2xl text-lg shadow-inner focus:ring-2 focus:ring-blue-500/30"
                    />
                    <div className="text-center">
                      <span className="text-slate-500 dark:text-slate-400 font-medium">{texts.or}</span>
                    </div>
                    <label className="cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="sr-only"
                      />
                      <div className="flex items-center justify-center gap-3 p-6 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-2xl hover:border-blue-400 transition-all duration-300 hover:bg-slate-50/50 dark:hover:bg-slate-700/50">
                        <Upload className="w-6 h-6 text-slate-500" />
                        <span className="text-slate-600 dark:text-slate-400 font-semibold text-lg">{texts.uploadImage}</span>
                      </div>
                    </label>
                  </div>
                </div>

                <div>
                  <Label className="text-slate-700 dark:text-slate-300 font-semibold text-lg">{texts.productBarcode}</Label>
                  <BarcodeInput
                    value={formData.barcode}
                    onChange={(value) => setFormData({ ...formData, barcode: value })}
                    label={texts.productBarcode}
                    placeholder={texts.scanBarcode}
                  />
                </div>
              </div>

              <div className="lg:col-span-2 flex gap-4 pt-8">
                <Button 
                  type="submit" 
                  className="flex-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-600 hover:from-blue-600 hover:via-purple-600 hover:to-indigo-700 text-white h-16 rounded-2xl text-xl font-semibold shadow-xl hover:shadow-2xl transition-all duration-300"
                >
                  {editingProduct ? texts.editProduct : texts.addProduct}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={resetForm}
                  className="px-12 h-16 rounded-2xl text-xl font-semibold border-2 hover:bg-slate-50 dark:hover:bg-slate-700/50"
                >
                  {texts.cancel}
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Enhanced Products Table */}
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl shadow-lg border border-white/20 overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-slate-200/50 dark:border-slate-700/50 bg-gradient-to-r from-slate-50/50 to-blue-50/50 dark:from-slate-800/50 dark:to-slate-700/50">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">
                  {texts.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {filteredProducts.length} {texts.productsFound}
                </p>
              </div>
              <div className="w-full sm:w-auto">
                <div className="px-3 py-1.5 bg-green-100 dark:bg-green-900/30 rounded-lg text-sm">
                  <span className="text-green-700 dark:text-green-300 font-medium">
                    {texts.totalValue} ${filteredProducts.reduce((sum, p) => sum + getInventoryValue(p), 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            {filteredProducts.length > 0 ? (
              <table className="w-full border-separate border-spacing-0">
                <thead>
                  <tr>
                    <th className="sticky top-0 border-b-2 border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 p-3 sm:p-4">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{texts.tableProduct}</span>
                    </th>
                    <th className="sticky top-0 border-b-2 border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 p-3 sm:p-4">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{texts.tableCategory}</span>
                    </th>
                    <th className="sticky top-0 border-b-2 border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 p-3 sm:p-4">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{texts.tableBarcode}</span>
                    </th>
                    <th className="sticky top-0 border-b-2 border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 p-3 sm:p-4">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{texts.tableStock}</span>
                    </th>
                    <th className="sticky top-0 border-b-2 border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 p-3 sm:p-4">
                      <span className="text-sm font-semibold text-red-600 dark:text-red-400">{texts.tablePurchasePrice}</span>
                    </th>
                    <th className="sticky top-0 border-b-2 border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 p-3 sm:p-4">
                      <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">{texts.tableSellingPrice}</span>
                    </th>
                    <th className="sticky top-0 border-b-2 border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 p-3 sm:p-4">
                      <span className="text-sm font-semibold text-green-600 dark:text-green-400">{texts.tableProfitMargin}</span>
                    </th>
                    <th className="sticky top-0 border-b-2 border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 p-3 sm:p-4">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{texts.tableExpiryStatus}</span>
                    </th>
                    <th className="sticky top-0 border-b-2 border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 p-3 sm:p-4">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{texts.tableActions}</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="relative">
                  {paginatedProducts.map((product, index) => {
                    const stockStatus = getStockStatus(product);
                    const { profit, margin } = calculateProfit(product);
                    const expiryStatus = product.expiryDate ? getExpiryStatus(product.expiryDate) : null;

                    return (
                      <tr 
                        key={product.id}
                        className={`
                          ${index % 2 === 0 
                            ? 'bg-white dark:bg-slate-800' 
                            : 'bg-slate-50/50 dark:bg-slate-800/50'
                          }
                          hover:bg-blue-50/50 dark:hover:bg-slate-700/50 transition-colors
                          group
                        `}
                      >
                        <td className="p-3 sm:p-4 border-b border-dotted border-slate-200 dark:border-slate-700 relative after:absolute after:right-0 after:top-2 after:bottom-2 after:w-px after:border-r after:border-dotted after:border-slate-200 dark:after:border-slate-700">
                          <div className="flex items-center gap-3">
                            {product.image && (
                              <img
                                src={product.image}
                                alt={product.name}
                                className="w-10 h-10 object-cover rounded-lg shadow-sm"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            )}
                            <div>
                              <div className="font-medium text-slate-800 dark:text-slate-200">
                                {product.name}
                              </div>
                              {isWeightProduct(product) && (
                                <span className="text-[10px] uppercase tracking-wide text-blue-600 dark:text-blue-400">
                                  {texts.weightBadge}
                                </span>
                              )}
                              {product.description && (
                                <div className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                                  {product.description.length > 20 
                                    ? `${product.description.substring(0, 20)}...` 
                                    : product.description}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="p-3 sm:p-4 border-b border-dotted border-slate-200 dark:border-slate-700 relative after:absolute after:right-0 after:top-2 after:bottom-2 after:w-px after:border-r after:border-dotted after:border-slate-200 dark:after:border-slate-700">
                          <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-blue-100/80 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300 rounded-lg whitespace-nowrap overflow-hidden max-w-[120px]">
                            {product.category}
                          </span>
                        </td>
                        <td className="p-3 sm:p-4 border-b border-dotted border-slate-200 dark:border-slate-700 relative after:absolute after:right-0 after:top-2 after:bottom-2 after:w-px after:border-r after:border-dotted after:border-slate-200 dark:after:border-slate-700">
                          <div className="font-mono text-xs bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded-lg whitespace-nowrap overflow-hidden max-w-[120px] text-slate-600 dark:text-slate-300">
                            {product.barcode || 'N/A'}
                          </div>
                        </td>
                        <td className="p-3 sm:p-4 border-b border-dotted border-slate-200 dark:border-slate-700 relative after:absolute after:right-0 after:top-2 after:bottom-2 after:w-px after:border-r after:border-dotted after:border-slate-200 dark:after:border-slate-700">
                          <div className="flex items-center gap-2">
                            <span className={`inline-flex items-center px-2 py-1 text-xs font-medium whitespace-nowrap overflow-hidden ${stockStatus.color} rounded-lg max-w-[100px]`}>
                              {stockStatus.status}
                            </span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              {isWeightProduct(product)
                                ? formatWeightStock(product.quantity, settings.language)
                                : product.quantity}
                            </span>
                            {isLowStock(product, settings.minStockThreshold ?? 5) && (
                              <AlertTriangle className="w-4 h-4 text-orange-500 flex-shrink-0" />
                            )}
                          </div>
                        </td>
                        <td className="p-3 sm:p-4 border-b border-dotted border-slate-200 dark:border-slate-700 relative after:absolute after:right-0 after:top-2 after:bottom-2 after:w-px after:border-r after:border-dotted after:border-slate-200 dark:after:border-slate-700">
                          <span className="font-medium text-red-600 dark:text-red-400">
                            ${(product.purchasePrice || 0).toFixed(2)}
                            {isWeightProduct(product) && (
                              <span className="text-xs text-slate-500 dark:text-slate-400"> /kg</span>
                            )}
                          </span>
                        </td>
                        <td className="p-3 sm:p-4 border-b border-dotted border-slate-200 dark:border-slate-700 relative after:absolute after:right-0 after:top-2 after:bottom-2 after:w-px after:border-r after:border-dotted after:border-slate-200 dark:after:border-slate-700">
                          <span className="font-medium text-blue-600 dark:text-blue-400">
                            ${(product.sellingPrice || 0).toFixed(2)}
                            {isWeightProduct(product) && (
                              <span className="text-xs text-slate-500 dark:text-slate-400"> /kg</span>
                            )}
                          </span>
                        </td>
                        <td className="p-3 sm:p-4 border-b border-dotted border-slate-200 dark:border-slate-700 relative after:absolute after:right-0 after:top-2 after:bottom-2 after:w-px after:border-r after:border-dotted after:border-slate-200 dark:after:border-slate-700">
                          <div className="space-y-1">
                            <div className={`font-medium ${profit > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                              ${(profit || 0).toFixed(2)}
                            </div>
                            <div className="flex items-center gap-1.5 text-sm">
                              <span className={profit > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}>
                                {margin || '0.0'}%
                              </span>
                              <span className="text-slate-500 dark:text-slate-400 text-xs">
                                {texts.margin}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="p-3 sm:p-4 border-b border-dotted border-slate-200 dark:border-slate-700 relative after:absolute after:right-0 after:top-2 after:bottom-2 after:w-px after:border-r after:border-dotted after:border-slate-200 dark:after:border-slate-700">
                          <div className="space-y-1">
                            <div className={`inline-flex items-center px-2 py-1 text-xs font-medium whitespace-nowrap overflow-hidden ${expiryStatus?.color} rounded-lg max-w-[100px]`}>
                              {expiryStatus?.status}
                            </div>
                            {product.expiryDate && (
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {texts.expiresPrefix} {expiryStatus?.formattedDate}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="p-3 sm:p-4 border-b border-dotted border-slate-200 dark:border-slate-700 relative after:absolute after:right-0 after:top-2 after:bottom-2 after:w-px after:border-r after:border-dotted after:border-slate-200 dark:after:border-slate-700">
                          <div className="flex items-center justify-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEdit(product)}
                              className="rounded-xl hover:bg-blue-50 hover:border-blue-300 transition-all duration-200"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDelete(product)}
                              className="rounded-xl hover:bg-red-50 hover:border-red-300 text-red-600 hover:text-red-700 transition-all duration-200"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="text-center py-12">
                <Package className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                <p className="text-slate-500 dark:text-slate-400">No products found</p>
              </div>
            )}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-4 border-t border-slate-200 dark:border-slate-700">
              <div className="text-sm text-slate-600 dark:text-slate-400">
                {settings.language === 'ar' 
                  ? `${texts.showingResults} ${((currentPage - 1) * productsPerPage) + 1} ${texts.ofResults} ${Math.min(currentPage * productsPerPage, filteredProducts.length)} ${texts.ofResults} ${filteredProducts.length} ${texts.results}`
                  : `${texts.showingResults} ${((currentPage - 1) * productsPerPage) + 1} to ${Math.min(currentPage * productsPerPage, filteredProducts.length)} ${texts.ofResults} ${filteredProducts.length} ${texts.results}`
                }
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className="hidden sm:flex"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <ChevronLeft className="w-4 h-4 -ml-2" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                {(() => {
                  const pages = [];
                  const maxVisible = 5;
                  let start = Math.max(1, currentPage - 2);
                  let end = Math.min(totalPages, start + maxVisible - 1);
                  
                  // Adjust start if we're near the end
                  if (end === totalPages) {
                    start = Math.max(1, end - maxVisible + 1);
                  }

                  // Add first page if not in range
                  if (start > 1) {
                    pages.push(
                      <Button
                        key={1}
                        variant={currentPage === 1 ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentPage(1)}
                        className={`w-9 ${currentPage === 1 ? 'bg-blue-600 text-white' : ''}`}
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
                        variant={currentPage === i ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentPage(i)}
                        className={`w-9 ${currentPage === i ? 'bg-blue-600 text-white' : ''}`}
                      >
                        {i}
                      </Button>
                    );
                  }

                  // Add last page if not in range
                  if (end < totalPages) {
                    if (end < totalPages - 1) {
                      pages.push(
                        <span key="end-ellipsis" className="px-2 text-slate-400">...</span>
                      );
                    }
                    pages.push(
                      <Button
                        key={totalPages}
                        variant={currentPage === totalPages ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentPage(totalPages)}
                        className={`w-9 ${currentPage === totalPages ? 'bg-blue-600 text-white' : ''}`}
                        >
                        {totalPages}
                      </Button>
                      );
                  }

                  return <>{pages}</>;
                })()}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                  className="hidden sm:flex"
                    >
                  <ChevronRight className="w-4 h-4" />
                  <ChevronRight className="w-4 h-4 -ml-2" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>

      <AlertDialog open={showAlert} onOpenChange={setShowAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{alertTitle}</AlertDialogTitle>
            <AlertDialogDescription>{alertMessage}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setShowAlert(false)}>OK</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!productToDelete} onOpenChange={(open) => {
        if (!open) setProductToDelete(null);
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Product</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{productToDelete?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setProductToDelete(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
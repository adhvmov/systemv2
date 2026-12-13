export type SaleType = 'unit' | 'weight';

export interface Product {
  id: string;
  name: string;
  description?: string;
  category: string;
  purchasePrice: number;
  sellingPrice: number;
  expiryDate?: string;
  /** Unit products: piece count. Weight products: grams in stock. */
  quantity: number;
  saleType?: SaleType;
  barcode?: string;
  image?: string;
}

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  /** Grams sold when saleType is weight */
  weightGrams?: number;
  saleType?: SaleType;
  price: number;
  cost: number;
  purchasePrice: number;
  profit: number;
  hasOffer?: boolean;
  isFree?: boolean;
}

export interface Sale {
  id: string;
  date: string;
  timestamp: string;
  items: SaleItem[];
  total: number;
  profit: number;
  profitMargin?: number;
  isRefund: boolean;
  isCredit: boolean;
  isReplacement?: boolean;
  debtorName?: string;
  remainingAmount?: number;
  paidAmount?: number;
  discount?: number;
}

export interface Debtor {
  id: string;
  name: string;
  totalDebt: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  sales: string[];
}

export interface TopSellingProduct {
  id: string;
  name: string;
  totalQuantitySold: number;
  totalRevenue: number;
  salesCount: number;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  totalPurchases: number;
  outstandingBalance: number;
}

export interface SupplierInvoice {
  id: string;
  supplierId: string;
  supplierName: string;
  invoiceNumber: string;
  invoiceDate: string;
  totalAmount: number;
  paidAmount: number;
  remainingBalance: number;
  invoiceImage?: string;
  items: string;
  notes?: string;
}

export interface SupplierPayment {
  id: string;
  invoiceId: string;
  supplierId: string;
  amount: number;
  date: string;
  timestamp: string;
  notes?: string;
  paymentMethod: 'cash' | 'bank_transfer' | 'check' | 'other';
  referenceNumber?: string;
}

export type BackupInterval = 'daily' | 'weekly' | 'monthly' | 'custom';

export interface BackupSettings {
  isEnabled: boolean;
  interval: BackupInterval;
  customDays?: number;
  lastBackup?: string;
  savePath: string;
  includeExcelExport: boolean;
  nextBackupDate?: string;
}

export interface Settings {
  minStockThreshold: number;
  language: 'en' | 'ar';
  backup: BackupSettings;
} 
import type { Product, SaleItem, SaleType } from '@/types';

export const GRAMS_PER_KG = 1000;
export const DEFAULT_SALE_GRAMS = 250;

export function normalizeSaleType(saleType?: SaleType): SaleType {
  return saleType === 'weight' ? 'weight' : 'unit';
}

export function isWeightProduct(product: { saleType?: SaleType }): boolean {
  return normalizeSaleType(product.saleType) === 'weight';
}

export function kgToGrams(kg: number): number {
  return Math.round(kg * GRAMS_PER_KG);
}

export function gramsToKg(grams: number): number {
  return grams / GRAMS_PER_KG;
}

export function formatWeightStock(
  grams: number,
  language: 'en' | 'ar' = 'en'
): string {
  if (!Number.isFinite(grams) || grams <= 0) {
    return language === 'ar' ? '0 جم' : '0 g';
  }

  if (grams >= GRAMS_PER_KG) {
    const kg = gramsToKg(grams);
    const formatted = kg >= 10 ? kg.toFixed(1) : kg.toFixed(2);
    return language === 'ar' ? `${formatted} كجم` : `${formatted} kg`;
  }

  return language === 'ar' ? `${Math.round(grams)} جم` : `${Math.round(grams)} g`;
}

export function formatPriceLabel(
  saleType: SaleType | undefined,
  baseLabel: string,
  language: 'en' | 'ar' = 'en'
): string {
  if (normalizeSaleType(saleType) === 'weight') {
    return language === 'ar' ? `${baseLabel} (لكل كجم)` : `${baseLabel} (per kg)`;
  }
  return baseLabel;
}

export function formatStockLabel(
  saleType: SaleType | undefined,
  baseLabel: string,
  language: 'en' | 'ar' = 'en'
): string {
  if (normalizeSaleType(saleType) === 'weight') {
    return language === 'ar' ? `${baseLabel} (كجم)` : `${baseLabel} (kg)`;
  }
  return baseLabel;
}

export interface AmountInput {
  quantity: number;
  weightGrams?: number;
  saleType?: SaleType;
  isFree?: boolean;
}

export function getSoldAmount(item: AmountInput): number {
  if (normalizeSaleType(item.saleType) === 'weight') {
    return item.weightGrams ?? 0;
  }
  return item.quantity;
}

export function getLineMultiplier(item: AmountInput): number {
  if (item.isFree) return 0;
  if (normalizeSaleType(item.saleType) === 'weight') {
    return gramsToKg(item.weightGrams ?? 0);
  }
  return item.quantity;
}

export function getLineRevenue(price: number, item: AmountInput): number {
  return price * getLineMultiplier(item);
}

export function getLineProfit(
  sellingPrice: number,
  purchasePrice: number,
  item: AmountInput,
  offerProfitPerUnit?: number
): number {
  if (item.isFree) return 0;

  const multiplier = getLineMultiplier(item);
  if (offerProfitPerUnit != null) {
    return offerProfitPerUnit * multiplier;
  }

  return (sellingPrice - purchasePrice) * multiplier;
}

export function getInventoryValue(product: Pick<Product, 'sellingPrice' | 'quantity' | 'saleType'>): number {
  if (isWeightProduct(product)) {
    return product.sellingPrice * gramsToKg(product.quantity);
  }
  return product.sellingPrice * product.quantity;
}

export function getUnitProfit(
  product: Pick<Product, 'purchasePrice' | 'sellingPrice' | 'saleType'>,
  offerProfitPerKg?: number
): number {
  if (offerProfitPerKg != null) {
    return offerProfitPerKg;
  }
  return product.sellingPrice - product.purchasePrice;
}

export function getProfitMargin(
  product: Pick<Product, 'purchasePrice' | 'sellingPrice' | 'saleType'>,
  offerProfit?: number,
  offerPrice?: number
): number {
  const profit = offerProfit ?? getUnitProfit(product);
  const priceBase = offerPrice ?? product.sellingPrice;
  if (!priceBase) return 0;
  return (profit / priceBase) * 100;
}

export function isOutOfStock(product: Pick<Product, 'quantity'>): boolean {
  return product.quantity <= 0;
}

export function isLowStock(
  product: Pick<Product, 'quantity' | 'saleType'>,
  threshold: number
): boolean {
  if (product.quantity <= 0) return false;

  if (isWeightProduct(product)) {
    return product.quantity <= kgToGrams(threshold);
  }

  return product.quantity <= threshold;
}

export function getStockDeduction(
  product: Pick<Product, 'saleType'>,
  quantity: number,
  weightGrams?: number
): number {
  if (isWeightProduct(product)) {
    return weightGrams ?? 0;
  }
  return quantity;
}

export function parseStockInput(
  saleType: SaleType,
  rawValue: string
): number {
  const parsed = parseFloat(rawValue);
  if (Number.isNaN(parsed) || parsed < 0) return 0;

  if (saleType === 'weight') {
    return kgToGrams(parsed);
  }

  return Math.floor(parsed);
}

export function stockToFormValue(
  product: Pick<Product, 'quantity' | 'saleType'>
): string {
  if (isWeightProduct(product)) {
    return gramsToKg(product.quantity).toString();
  }
  return product.quantity.toString();
}

export function getSaleItemRevenue(item: Pick<SaleItem, 'quantity' | 'price' | 'weightGrams' | 'saleType' | 'isFree'>): number {
  return getLineRevenue(item.price, item);
}

export function getSaleItemSoldAmount(item: Pick<SaleItem, 'quantity' | 'weightGrams' | 'saleType'>): number {
  return getSoldAmount(item);
}

export function formatSaleItemQuantity(
  item: Pick<SaleItem, 'quantity' | 'weightGrams' | 'saleType'>,
  language: 'en' | 'ar' = 'en'
): string {
  if (normalizeSaleType(item.saleType) === 'weight' && item.weightGrams != null) {
    return formatWeightStock(item.weightGrams, language);
  }
  return `${item.quantity}x`;
}

export function buildSaleItemFromCart(
  product: Product,
  options: {
    quantity: number;
    weightGrams?: number;
    hasOffer?: boolean;
    isFree?: boolean;
    offerPrice?: number;
    offerProfit?: number;
  }
): SaleItem {
  const saleType = normalizeSaleType(product.saleType);
  const amount: AmountInput = {
    quantity: options.quantity,
    weightGrams: options.weightGrams,
    saleType,
    isFree: options.isFree,
  };

  const sellingPrice = options.offerPrice ?? product.sellingPrice;
  const profit = getLineProfit(
    sellingPrice,
    product.purchasePrice ?? 0,
    amount,
    options.offerProfit
  );

  return {
    productId: product.id,
    productName: product.name,
    quantity: saleType === 'weight' ? 1 : options.quantity,
    weightGrams: saleType === 'weight' ? options.weightGrams : undefined,
    saleType,
    price: sellingPrice,
    purchasePrice: product.purchasePrice ?? 0,
    cost: product.purchasePrice ?? 0,
    profit,
    hasOffer: options.hasOffer,
    isFree: options.isFree,
  };
}

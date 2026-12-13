import { describe, expect, it } from 'vitest';
import {
  buildSaleItemFromCart,
  formatSaleItemQuantity,
  formatWeightStock,
  getInventoryValue,
  getLineProfit,
  getLineRevenue,
  getSaleItemRevenue,
  isLowStock,
  isWeightProduct,
  kgToGrams,
  parseStockInput,
} from './weightUtils';
import type { Product } from '@/types';

const unitProduct: Product = {
  id: '1',
  name: 'Soap',
  category: 'Hygiene',
  purchasePrice: 2,
  sellingPrice: 5,
  quantity: 10,
  saleType: 'unit',
};

const weightProduct: Product = {
  id: '2',
  name: 'Rice',
  category: 'Food',
  purchasePrice: 10,
  sellingPrice: 15,
  quantity: kgToGrams(5),
  saleType: 'weight',
};

describe('weightUtils', () => {
  it('detects weight products', () => {
    expect(isWeightProduct(unitProduct)).toBe(false);
    expect(isWeightProduct(weightProduct)).toBe(true);
    expect(isWeightProduct({ saleType: undefined })).toBe(false);
  });

  it('converts kg to grams for stock input', () => {
    expect(parseStockInput('weight', '2.5')).toBe(2500);
    expect(parseStockInput('unit', '12')).toBe(12);
  });

  it('calculates unit line revenue and profit', () => {
    expect(getLineRevenue(5, { quantity: 3, saleType: 'unit' })).toBe(15);
    expect(getLineProfit(5, 2, { quantity: 3, saleType: 'unit' })).toBe(9);
  });

  it('calculates weight line revenue and profit', () => {
    expect(
      getLineRevenue(15, { quantity: 1, weightGrams: 500, saleType: 'weight' })
    ).toBe(7.5);
    expect(
      getLineProfit(15, 10, { quantity: 1, weightGrams: 500, saleType: 'weight' })
    ).toBe(2.5);
  });

  it('calculates inventory value by sale type', () => {
    expect(getInventoryValue(unitProduct)).toBe(50);
    expect(getInventoryValue(weightProduct)).toBe(75);
  });

  it('uses offer profit per kg for weight products', () => {
    expect(
      getLineProfit(12, 10, { quantity: 1, weightGrams: 1000, saleType: 'weight' }, 3)
    ).toBe(3);
  });

  it('builds sale items with correct weight fields', () => {
    const item = buildSaleItemFromCart(weightProduct, {
      quantity: 0,
      weightGrams: 750,
      hasOffer: false,
      isFree: false,
    });

    expect(item.saleType).toBe('weight');
    expect(item.weightGrams).toBe(750);
    expect(item.profit).toBe(3.75);
    expect(getSaleItemRevenue(item)).toBe(11.25);
  });

  it('formats sale quantities for display', () => {
    expect(
      formatSaleItemQuantity({ quantity: 2, saleType: 'unit' })
    ).toBe('2x');
    expect(
      formatSaleItemQuantity({ quantity: 1, weightGrams: 500, saleType: 'weight' })
    ).toBe('500 g');
  });

  it('formats weight stock labels', () => {
    expect(formatWeightStock(500)).toBe('500 g');
    expect(formatWeightStock(2500)).toBe('2.50 kg');
  });

  it('checks low stock using kg threshold for weight products', () => {
    expect(isLowStock({ ...weightProduct, quantity: kgToGrams(6) }, 5)).toBe(false);
    expect(isLowStock({ ...weightProduct, quantity: kgToGrams(4) }, 5)).toBe(true);
    expect(isLowStock(unitProduct, 5)).toBe(false);
    expect(isLowStock({ ...unitProduct, quantity: 3 }, 5)).toBe(true);
  });
});

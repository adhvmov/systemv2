export const STORE_NAME = 'ALRAHMAN STORE';
export const STORE_PHONE = '01016336988';
export const APP_NAME = 'ALRAHMAN STORE';
export const EXPORT_FILE_PREFIX = 'alrahman-store';

export function getStoreHeaderHtml(language: 'en' | 'ar' = 'en'): string {
  const phoneLabel = language === 'ar' ? 'الهاتف' : 'Phone';
  return `
    <h1 style="margin: 0; font-size: 24px;">${STORE_NAME}</h1>
    <p style="margin: 5px 0; color: #666;">${phoneLabel}: ${STORE_PHONE}</p>
  `;
}

export function getInvoiceFooterHtml(): string {
  return `
    <p style="margin: 5px 0; color: #666;">${STORE_NAME}</p>
    <p style="margin: 5px 0;">Thank you for your business!</p>
  `;
}

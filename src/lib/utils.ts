import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'

// Initialize dayjs plugins
dayjs.extend(utc)
dayjs.extend(timezone)
dayjs.tz.setDefault("Africa/Cairo")  // Set Cairo as the default timezone

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
}

export function formatDate(date: string | Date, format: string = 'DD/MM/YYYY'): string {
  try {
    // Convert input to dayjs object with Cairo timezone
    const d = dayjs(date).tz("Africa/Cairo");
    
    if (!d.isValid()) {
    console.warn('Invalid date provided to formatDate:', date);
    return '';
  }
  
    // If format is 'HH:mm', return time in 12-hour format
    if (format === 'HH:mm') {
      return d.format('h:mm A'); // This will give us "1:30 PM" format
    }

    // For other formats, replace the format tokens as needed
    let finalFormat = format;
    if (format.includes('HH:mm')) {
      finalFormat = format.replace('HH:mm', 'h:mm A');
    }

    // For Arabic locale, use Arabic numerals
    if (format === 'DD/MM/YYYY' && document?.documentElement?.dir === 'rtl') {
      return d.format(finalFormat)
        .replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
    }

    return d.format(finalFormat);
  } catch (error) {
    console.error('Error formatting date:', error);
    return '';
  }
}

export function parseDate(dateStr: string): Date {
  // Try to parse various formats
  const formats = [
    // DD/MM/YYYY
    {
      regex: /^(\d{2})\/(\d{2})\/(\d{4})$/,
      parse: (matches: RegExpMatchArray) => new Date(
        parseInt(matches[3]),
        parseInt(matches[2]) - 1,
        parseInt(matches[1])
      )
    },
    // YYYY-MM-DD
    {
      regex: /^(\d{4})-(\d{2})-(\d{2})$/,
      parse: (matches: RegExpMatchArray) => new Date(
        parseInt(matches[1]),
        parseInt(matches[2]) - 1,
        parseInt(matches[3])
      )
    },
    // ISO string
    {
      regex: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/,
      parse: (matches: RegExpMatchArray) => new Date(dateStr)
    }
  ];

  for (const format of formats) {
    const matches = dateStr.match(format.regex);
    if (matches) {
      return format.parse(matches);
    }
  }

  // Fallback to standard parsing
  return new Date(dateStr);
}

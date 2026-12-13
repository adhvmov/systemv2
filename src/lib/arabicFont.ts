import { jsPDF } from 'jspdf';

// Configure font for jsPDF
export const configureArabicFont = (doc: jsPDF) => {
  try {
    // Use standard font with encoding
    doc.addFont('Amiri-Regular.ttf', 'Amiri', 'normal');
    doc.setFont('Amiri');
    
    // Configure for RTL text
    doc.setR2L(true);
    doc.setLanguage('ar');
    
    return true;
  } catch (error) {
    console.error('Error configuring Arabic font:', error);
    return false;
  }
};

// Helper function to handle RTL text
export const formatRTLText = (text: string) => {
  if (!text) return '';
  
  // Convert numbers to Arabic numerals
  const arabicNumerals = {
    '0': '٠', '1': '١', '2': '٢', '3': '٣', '4': '٤',
    '5': '٥', '6': '٦', '7': '٧', '8': '٨', '9': '٩'
  };

  // Replace numbers with Arabic numerals and handle special characters
  const withArabicNumbers = text.replace(/[0-9]/g, match => arabicNumerals[match as keyof typeof arabicNumerals])
    .replace(/\$/g, 'د.إ '); // Replace $ with AED symbol
  
  // Handle RTL text properly
  return withArabicNumbers;
}; 
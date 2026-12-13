import { useState } from 'react';
import { Plus, Upload, User, FileText, DollarSign, Calendar, Image, CreditCard, History, Trash2 } from 'lucide-react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Supplier as SupplierType, SupplierInvoice, SupplierPayment } from '@/types';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { formatDate } from '@/lib/utils';

export const Suppliers = () => {
  const [suppliers, setSuppliers] = useLocalStorage<SupplierType[]>('suppliers', []);
  const [invoices, setInvoices] = useLocalStorage<SupplierInvoice[]>('supplier-invoices', []);
  const [payments, setPayments] = useLocalStorage<SupplierPayment[]>('supplier-payments', []);
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierType | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<SupplierInvoice | null>(null);
  const [settings] = useLocalStorage('settings', { language: 'en' });
  const [supplierToDelete, setSupplierToDelete] = useState<SupplierType | null>(null);
  const [invoiceToDelete, setInvoiceToDelete] = useState<SupplierInvoice | null>(null);

  const [supplierForm, setSupplierForm] = useState({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
  });

  const [invoiceForm, setInvoiceForm] = useState({
    supplierId: '',
    invoiceNumber: '',
    invoiceDate: '',
    totalAmount: '',
    paidAmount: '',
    invoiceImage: '',
    items: '',
  });

  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    date: new Date().toISOString().split('T')[0],
    notes: '',
    paymentMethod: 'cash' as const,
    referenceNumber: '',
  });

  const remainingBalance = invoiceForm.totalAmount && invoiceForm.paidAmount 
    ? parseFloat(invoiceForm.totalAmount) - parseFloat(invoiceForm.paidAmount) 
    : 0;

  const resetSupplierForm = () => {
    setSupplierForm({
      name: '',
      contactPerson: '',
      phone: '',
      email: '',
      address: '',
    });
    setShowSupplierForm(false);
  };

  const resetInvoiceForm = () => {
    setInvoiceForm({
      supplierId: '',
      invoiceNumber: '',
      invoiceDate: '',
      totalAmount: '',
      paidAmount: '',
      invoiceImage: '',
      items: '',
    });
    setShowInvoiceForm(false);
    setSelectedSupplier(null);
  };

  const handleSupplierSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newSupplier: SupplierType = {
      id: Date.now().toString(),
      ...supplierForm,
      totalPurchases: 0,
      outstandingBalance: 0,
    };
    setSuppliers([...suppliers, newSupplier]);
    resetSupplierForm();
  };

  const handleInvoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier) return;

    const totalAmount = parseFloat(invoiceForm.totalAmount);
    const paidAmount = parseFloat(invoiceForm.paidAmount);
    const balance = totalAmount - paidAmount;

    const newInvoice: SupplierInvoice = {
      id: Date.now().toString(),
      supplierId: selectedSupplier.id,
      supplierName: selectedSupplier.name,
      invoiceNumber: invoiceForm.invoiceNumber,
      invoiceDate: invoiceForm.invoiceDate,
      totalAmount,
      paidAmount,
      remainingBalance: balance,
      invoiceImage: invoiceForm.invoiceImage,
      items: invoiceForm.items,
    };

    setInvoices([...invoices, newInvoice]);

    // Update supplier totals
    setSuppliers(suppliers.map(supplier => 
      supplier.id === selectedSupplier.id
        ? {
            ...supplier,
            totalPurchases: supplier.totalPurchases + totalAmount,
            outstandingBalance: supplier.outstandingBalance + balance,
          }
        : supplier
    ));

    resetInvoiceForm();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setInvoiceForm({ ...invoiceForm, invoiceImage: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const formatDateTime = (date: string) => {
    const d = new Date(date);
    return {
      date: formatDate(d),
      time: formatDate(d, 'HH:mm')
    };
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice || !selectedSupplier) return;

    const paymentAmount = parseFloat(paymentForm.amount);
    if (isNaN(paymentAmount) || paymentAmount <= 0) return;

    const now = new Date();
    const newPayment: SupplierPayment = {
      id: Date.now().toString(),
      invoiceId: selectedInvoice.id,
      supplierId: selectedSupplier.id,
      amount: paymentAmount,
      date: paymentForm.date,
      timestamp: now.toISOString(),
      notes: paymentForm.notes,
      paymentMethod: paymentForm.paymentMethod,
      referenceNumber: paymentForm.referenceNumber,
    };

    // Update invoice
    const updatedInvoice = {
      ...selectedInvoice,
      paidAmount: selectedInvoice.paidAmount + paymentAmount,
      remainingBalance: selectedInvoice.remainingBalance - paymentAmount,
    };

    // Update supplier
    const updatedSupplier = {
      ...selectedSupplier,
      outstandingBalance: selectedSupplier.outstandingBalance - paymentAmount,
    };

    // Save all updates
    setPayments([...payments, newPayment]);
    setInvoices(invoices.map(inv => inv.id === selectedInvoice.id ? updatedInvoice : inv));
    setSuppliers(suppliers.map(sup => sup.id === selectedSupplier.id ? updatedSupplier : sup));

    // Reset form
    setPaymentForm({
      amount: '',
      date: new Date().toISOString().split('T')[0],
      notes: '',
      paymentMethod: 'cash',
      referenceNumber: '',
    });
    setShowPaymentForm(false);
  };

  const getInvoicePayments = (invoiceId: string) => {
    return payments
      .filter(payment => payment.invoiceId === invoiceId)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  };

  const totalOutstanding = suppliers.reduce((sum, supplier) => sum + supplier.outstandingBalance, 0);
  const totalPurchases = suppliers.reduce((sum, supplier) => sum + supplier.totalPurchases, 0);

  const handleQuickPay = (invoice: SupplierInvoice) => {
    const supplier = suppliers.find(s => s.id === invoice.supplierId);
    if (supplier) {
      setSelectedInvoice(invoice);
      setSelectedSupplier(supplier);
      setPaymentForm({
        ...paymentForm,
        amount: invoice.remainingBalance.toString(), // Pre-fill with full remaining amount
      });
      setShowPaymentForm(true);
    }
  };

  const handleDeleteSupplier = (supplier: SupplierType) => {
    setSupplierToDelete(supplier);
  };

  const handleDeleteInvoice = (invoice: SupplierInvoice) => {
    setInvoiceToDelete(invoice);
  };

  const confirmDeleteSupplier = () => {
    if (supplierToDelete) {
      // Remove all invoices and payments associated with this supplier
      const updatedInvoices = invoices.filter(inv => inv.supplierId !== supplierToDelete.id);
      const updatedPayments = payments.filter(pay => pay.supplierId !== supplierToDelete.id);
      
      setInvoices(updatedInvoices);
      setPayments(updatedPayments);
      setSuppliers(suppliers.filter(s => s.id !== supplierToDelete.id));
      setSupplierToDelete(null);
    }
  };

  const confirmDeleteInvoice = () => {
    if (invoiceToDelete) {
      // Remove all payments associated with this invoice
      const updatedPayments = payments.filter(pay => pay.invoiceId !== invoiceToDelete.id);
      
      // Update supplier's total purchases and outstanding balance
      const supplier = suppliers.find(s => s.id === invoiceToDelete.supplierId);
      if (supplier) {
        const updatedSupplier = {
          ...supplier,
          totalPurchases: supplier.totalPurchases - invoiceToDelete.totalAmount,
          outstandingBalance: supplier.outstandingBalance - invoiceToDelete.remainingBalance
        };
        setSuppliers(suppliers.map(s => s.id === supplier.id ? updatedSupplier : s));
      }

      setPayments(updatedPayments);
      setInvoices(invoices.filter(inv => inv.id !== invoiceToDelete.id));
      setInvoiceToDelete(null);
    }
  };

  const texts = {
    // Page Header
    title: settings.language === 'ar' ? 'إدارة الموردين' : 'Suppliers Management',
    subtitle: settings.language === 'ar' ? 'إدارة الموردين وتتبع الفواتير بكفاءة' : 'Manage your suppliers and track invoices efficiently',
    addInvoice: settings.language === 'ar' ? 'إضافة فاتورة' : 'Add Invoice',
    addSupplier: settings.language === 'ar' ? 'إضافة مورد' : 'Add Supplier',

    // Stats Cards
    totalSuppliers: settings.language === 'ar' ? 'إجمالي الموردين' : 'Total Suppliers',
    totalPurchases: settings.language === 'ar' ? 'إجمالي المشتريات' : 'Total Purchases',
    outstandingBalance: settings.language === 'ar' ? 'الرصيد المتبقي' : 'Outstanding Balance',

    // Add Supplier Form
    newSupplier: settings.language === 'ar' ? 'إضافة مورد جديد' : 'Add New Supplier',
    enterSupplierDetails: settings.language === 'ar' ? 'أدخل تفاصيل المورد' : 'Enter supplier details',
    supplierName: settings.language === 'ar' ? 'اسم المورد' : 'Supplier Name',
    contactPerson: settings.language === 'ar' ? 'الشخص المسؤول' : 'Contact Person',
    phone: settings.language === 'ar' ? 'الهاتف' : 'Phone',
    email: settings.language === 'ar' ? 'البريد الإلكتروني' : 'Email',
    address: settings.language === 'ar' ? 'العنوان' : 'Address',
    enterSupplierName: settings.language === 'ar' ? 'أدخل اسم المورد' : 'Enter supplier name',
    enterContactPerson: settings.language === 'ar' ? 'أدخل اسم الشخص المسؤول' : 'Enter contact person',
    enterPhone: settings.language === 'ar' ? 'أدخل رقم الهاتف' : 'Enter phone number',
    enterEmail: settings.language === 'ar' ? 'أدخل البريد الإلكتروني' : 'Enter email address',
    enterAddress: settings.language === 'ar' ? 'أدخل عنوان المورد' : 'Enter supplier address',

    // Add Invoice Form
    newInvoice: settings.language === 'ar' ? 'إضافة فاتورة جديدة' : 'Add New Invoice',
    recordInvoiceDetails: settings.language === 'ar' ? 'تسجيل تفاصيل فاتورة المورد' : 'Record supplier invoice details',
    selectSupplier: settings.language === 'ar' ? 'اختر المورد' : 'Select Supplier',
    invoiceNumber: settings.language === 'ar' ? 'رقم الفاتورة' : 'Invoice Number',
    invoiceDate: settings.language === 'ar' ? 'تاريخ الفاتورة' : 'Invoice Date',
    totalAmount: settings.language === 'ar' ? 'المبلغ الإجمالي' : 'Total Amount',
    paidAmount: settings.language === 'ar' ? 'المبلغ المدفوع' : 'Paid Amount',
    remainingBalance: settings.language === 'ar' ? 'الرصيد المتبقي' : 'Remaining Balance',
    itemsDescription: settings.language === 'ar' ? 'وصف المواد' : 'Items Description',
    describeItems: settings.language === 'ar' ? 'وصف المواد في هذه الفاتورة...' : 'Describe the items in this invoice...',
    invoiceImage: settings.language === 'ar' ? 'صورة الفاتورة' : 'Invoice Image',
    uploadInvoiceImage: settings.language === 'ar' ? 'رفع صورة الفاتورة' : 'Upload Invoice Image',

    // Payment Form
    processPayment: settings.language === 'ar' ? 'معالجة الدفع' : 'Process Payment',
    paymentAmount: settings.language === 'ar' ? 'مبلغ الدفع' : 'Payment Amount',
    paymentMethod: settings.language === 'ar' ? 'طريقة الدفع' : 'Payment Method',
    referenceNumber: settings.language === 'ar' ? 'رقم المرجع' : 'Reference Number',
    paymentDate: settings.language === 'ar' ? 'تاريخ الدفع' : 'Payment Date',
    notes: settings.language === 'ar' ? 'ملاحظات' : 'Notes',
    addPaymentNotes: settings.language === 'ar' ? 'أضف أي ملاحظات حول هذا الدفع' : 'Add any notes about this payment',

    // Payment Methods
    cash: settings.language === 'ar' ? 'نقدي' : 'Cash',
    bankTransfer: settings.language === 'ar' ? 'تحويل بنكي' : 'Bank Transfer',
    check: settings.language === 'ar' ? 'شيك' : 'Check',
    other: settings.language === 'ar' ? 'أخرى' : 'Other',

    // Table Headers
    supplier: settings.language === 'ar' ? 'المورد' : 'Supplier',
    contact: settings.language === 'ar' ? 'معلومات الاتصال' : 'Contact',
    purchases: settings.language === 'ar' ? ' قيمة المشتريات' : 'Purchases',
    outstanding: settings.language === 'ar' ? ' قيمة المتبقي' : 'Outstanding',
    actions: settings.language === 'ar' ? 'الإجراءات' : 'Actions',
    date: settings.language === 'ar' ? 'التاريخ' : 'Date',
    total: settings.language === 'ar' ? 'الإجمالي' : 'Total',
    paid: settings.language === 'ar' ? 'المدفوع' : 'Paid',
    balance: settings.language === 'ar' ? 'الرصيد' : 'Balance',
    image: settings.language === 'ar' ? 'الصورة' : 'Image',

    // Status and Actions
    pending: settings.language === 'ar' ? 'معلق' : 'Pending',
    paidStatus: settings.language === 'ar' ? 'مدفوع' : 'Paid',
    payInvoice: settings.language === 'ar' ? 'دفع الفاتورة' : 'Pay Invoice',
    delete: settings.language === 'ar' ? 'حذف' : 'Delete',
    cancel: settings.language === 'ar' ? 'إلغاء' : 'Cancel',

    // Confirmation Dialogs
    deleteSupplier: settings.language === 'ar' ? 'حذف المورد' : 'Delete Supplier',
    deleteSupplierConfirm: settings.language === 'ar' ? 'هل أنت متأكد من حذف المورد؟ سيتم حذف جميع الفواتير وسجلات الدفع المرتبطة به. لا يمكن التراجع عن هذا الإجراء.' : 'Are you sure you want to delete this supplier? This will also delete all associated invoices and payment records. This action cannot be undone.',
    deleteInvoice: settings.language === 'ar' ? 'حذف الفاتورة' : 'Delete Invoice',
    deleteInvoiceConfirm: settings.language === 'ar' ? 'هل أنت متأكد من حذف هذه الفاتورة؟ سيتم حذف جميع سجلات الدفع المرتبطة بها. لا يمكن التراجع عن هذا الإجراء.' : 'Are you sure you want to delete this invoice? This will also delete all associated payment records. This action cannot be undone.',

    // Empty States
    noSuppliersYet: settings.language === 'ar' ? 'لا يوجد موردين حتى الآن' : 'No Suppliers Yet',
    startByAdding: settings.language === 'ar' ? 'ابدأ بإضافة أول مورد' : 'Start by adding your first supplier',
    addFirstSupplier: settings.language === 'ar' ? 'إضافة أول مورد' : 'Add Your First Supplier',

    // Payment History
    paymentHistory: settings.language === 'ar' ? 'سجل المدفوعات' : 'Payment History',
    ref: settings.language === 'ar' ? 'المرجع:' : 'Ref:',
    note: settings.language === 'ar' ? 'ملاحظة:' : 'Note:',

    // List Headers and Dynamic Content
    suppliersList: settings.language === 'ar' ? 'قائمة الموردين' : 'Suppliers List',
    suppliersRegistered: settings.language === 'ar' ? 'مورد مسجل' : 'suppliers registered',
    invoicesRecorded: settings.language === 'ar' ? 'فاتورة مسجلة' : 'invoices recorded',
    invoiceHash: settings.language === 'ar' ? 'فاتورة رقم' : 'Invoice #',
    or: settings.language === 'ar' ? 'أو' : 'or',

    // Pluralization helper function
    getPlural: (count: number, singular: string) => {
      if (settings.language === 'ar') {
        return count === 1 ? `${count} ${singular}` : `${count} ${singular}ات`;
      }
      return `${count} ${singular}${count !== 1 ? 's' : ''}`;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            {texts.title}
          </h2>
          <p className="text-slate-600 dark:text-slate-400 mt-2">
            {texts.subtitle}
          </p>
        </div>
        <div className="flex gap-3">
          <Button
            onClick={() => setShowInvoiceForm(true)}
            className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white shadow-lg"
          >
            <FileText className="w-4 h-4 mr-2" />
            {texts.addInvoice}
          </Button>
          <Button
            onClick={() => setShowSupplierForm(true)}
            className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-lg"
          >
            <Plus className="w-4 h-4 mr-2" />
            {texts.addSupplier}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-lg border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <div className="p-3 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl">
              <User className="w-6 h-6 text-white" />
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">{suppliers.length}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{texts.totalSuppliers}</p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-lg border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <div className="p-3 bg-gradient-to-r from-green-500 to-green-600 rounded-xl">
              <DollarSign className="w-6 h-6 text-white" />
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">${totalPurchases.toFixed(2)}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{texts.totalPurchases}</p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-lg border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <div className="p-3 bg-gradient-to-r from-red-500 to-red-600 rounded-xl">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">${totalOutstanding.toFixed(2)}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{texts.outstandingBalance}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Add Supplier Form */}
      {showSupplierForm && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
              <User className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-200">{texts.newSupplier}</h3>
              <p className="text-slate-600 dark:text-slate-400">{texts.enterSupplierDetails}</p>
            </div>
          </div>

          <form onSubmit={handleSupplierSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="name" className="text-slate-700 dark:text-slate-300 font-semibold">{texts.supplierName}</Label>
              <Input
                id="name"
                value={supplierForm.name}
                onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
                required
                className="mt-2 h-12 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl"
                placeholder={texts.enterSupplierName}
              />
            </div>
            <div>
              <Label htmlFor="contactPerson" className="text-slate-700 dark:text-slate-300 font-semibold">{texts.contactPerson}</Label>
              <Input
                id="contactPerson"
                value={supplierForm.contactPerson}
                onChange={(e) => setSupplierForm({ ...supplierForm, contactPerson: e.target.value })}
                className="mt-2 h-12 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl"
                placeholder={texts.enterContactPerson}
              />
            </div>
            <div>
              <Label htmlFor="phone" className="text-slate-700 dark:text-slate-300 font-semibold">{texts.phone}</Label>
              <Input
                id="phone"
                value={supplierForm.phone}
                onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                className="mt-2 h-12 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl"
                placeholder={texts.enterPhone}
              />
            </div>
            <div>
              <Label htmlFor="email" className="text-slate-700 dark:text-slate-300 font-semibold">{texts.email}</Label>
              <Input
                id="email"
                type="email"
                value={supplierForm.email}
                onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })}
                className="mt-2 h-12 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl"
                placeholder={texts.enterEmail}
              />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="address" className="text-slate-700 dark:text-slate-300 font-semibold">{texts.address}</Label>
              <Textarea
                id="address"
                value={supplierForm.address}
                onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })}
                className="mt-2 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl resize-none"
                rows={3}
                placeholder={texts.enterAddress}
              />
            </div>
            <div className="md:col-span-2 flex gap-4 pt-4">
              <Button type="submit" className="flex-1 h-12 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white rounded-xl font-semibold">
                {texts.addSupplier}
              </Button>
              <Button type="button" variant="outline" onClick={resetSupplierForm} className="px-8 h-12 rounded-xl">
                {texts.cancel}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Add Invoice Form */}
      {showInvoiceForm && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-green-600 rounded-xl flex items-center justify-center">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-200">{texts.newInvoice}</h3>
              <p className="text-slate-600 dark:text-slate-400">{texts.recordInvoiceDetails}</p>
            </div>
          </div>

          <form onSubmit={handleInvoiceSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="supplier" className="text-slate-700 dark:text-slate-300 font-semibold">{texts.selectSupplier}</Label>
                <select
                  id="supplier"
                  value={invoiceForm.supplierId}
                  onChange={(e) => {
                    const supplier = suppliers.find(s => s.id === e.target.value);
                    setInvoiceForm({ ...invoiceForm, supplierId: e.target.value });
                    setSelectedSupplier(supplier || null);
                  }}
                  required
                  className="mt-2 w-full h-12 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl px-4 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">{texts.selectSupplier}</option>
                  {suppliers.map(supplier => (
                    <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="invoiceNumber" className="text-slate-700 dark:text-slate-300 font-semibold">{texts.invoiceNumber}</Label>
                <Input
                  id="invoiceNumber"
                  value={invoiceForm.invoiceNumber}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, invoiceNumber: e.target.value })}
                  required
                  className="mt-2 h-12 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl"
                  placeholder={texts.invoiceNumber}
                />
              </div>
              <div>
                <Label htmlFor="invoiceDate" className="text-slate-700 dark:text-slate-300 font-semibold">{texts.invoiceDate}</Label>
                <Input
                  id="invoiceDate"
                  type="date"
                  value={invoiceForm.invoiceDate}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, invoiceDate: e.target.value })}
                  required
                  className="mt-2 h-12 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl"
                />
                {invoiceForm.invoiceDate && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {formatDate(new Date(invoiceForm.invoiceDate))}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="totalAmount" className="text-slate-700 dark:text-slate-300 font-semibold">{texts.totalAmount}</Label>
                <Input
                  id="totalAmount"
                  type="number"
                  step="0.01"
                  value={invoiceForm.totalAmount}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, totalAmount: e.target.value })}
                  required
                  className="mt-2 h-12 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl"
                  placeholder={texts.totalAmount}
                />
              </div>
              <div>
                <Label htmlFor="paidAmount" className="text-slate-700 dark:text-slate-300 font-semibold">{texts.paidAmount}</Label>
                <Input
                  id="paidAmount"
                  type="number"
                  step="0.01"
                  value={invoiceForm.paidAmount}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, paidAmount: e.target.value })}
                  required
                  className="mt-2 h-12 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl"
                  placeholder={texts.paidAmount}
                />
              </div>
              <div>
                <Label className="text-slate-700 dark:text-slate-300 font-semibold">{texts.remainingBalance}</Label>
                <div className="mt-2 h-12 bg-slate-100 dark:bg-slate-700 rounded-xl flex items-center px-4">
                  <span className={`font-bold text-lg ${remainingBalance > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                    ${remainingBalance.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <Label htmlFor="items" className="text-slate-700 dark:text-slate-300 font-semibold">{texts.itemsDescription}</Label>
              <Textarea
                id="items"
                value={invoiceForm.items}
                onChange={(e) => setInvoiceForm({ ...invoiceForm, items: e.target.value })}
                className="mt-2 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl resize-none"
                rows={3}
                placeholder={texts.describeItems}
              />
            </div>

            <div>
              <Label className="text-slate-700 dark:text-slate-300 font-semibold">{texts.invoiceImage}</Label>
              <div className="mt-2 space-y-4">
                <Input
                  type="url"
                  value={invoiceForm.invoiceImage}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, invoiceImage: e.target.value })}
                  placeholder="https://example.com/invoice.jpg"
                  className="h-12 border-0 bg-slate-100 dark:bg-slate-700 rounded-xl"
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
                  <div className="flex items-center justify-center gap-3 p-6 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl hover:border-blue-400 transition-all duration-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                    <Upload className="w-6 h-6 text-slate-500" />
                    <span className="text-slate-600 dark:text-slate-400 font-semibold">{texts.uploadInvoiceImage}</span>
                  </div>
                </label>
                {invoiceForm.invoiceImage && (
                  <div className="mt-4">
                    <img 
                      src={invoiceForm.invoiceImage} 
                      alt="Invoice preview" 
                      className="max-w-full h-48 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-4 pt-4">
              <Button type="submit" disabled={!selectedSupplier} className="flex-1 h-12 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-xl font-semibold">
                {texts.addInvoice}
              </Button>
              <Button type="button" variant="outline" onClick={resetInvoiceForm} className="px-8 h-12 rounded-xl">
                {texts.cancel}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Suppliers List */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="p-6 border-b border-slate-200 dark:border-slate-700 bg-gradient-to-r from-slate-50 to-blue-50 dark:from-slate-800 dark:to-slate-700">
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">{texts.suppliersList}</h3>
          <p className="text-slate-600 dark:text-slate-400">
            {texts.getPlural(suppliers.length, settings.language === 'ar' ? 'مورد' : 'supplier')}
          </p>
        </div>
        
        <div className="overflow-x-auto">
          {suppliers.length > 0 ? (
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-700">
                <tr>
                  <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.supplier}</th>
                  <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.contact}</th>
                  <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.purchases}</th>
                  <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.outstanding}</th>
                  <th className="text-right p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.actions}</th>
                </tr>
              </thead>
              <tbody>
                {suppliers.map((supplier) => (
                  <tr key={supplier.id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                    <td className="p-4">
                      <div>
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{supplier.name}</div>
                        <div className="text-sm text-slate-500 dark:text-slate-400">{supplier.contactPerson}</div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="text-sm">
                        <div className="text-slate-800 dark:text-slate-200">{supplier.phone}</div>
                        <div className="text-slate-500 dark:text-slate-400">{supplier.email}</div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="font-semibold text-green-600 dark:text-green-400">
                        ${supplier.totalPurchases.toFixed(2)}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`font-semibold ${supplier.outstandingBalance > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                        ${supplier.outstandingBalance.toFixed(2)}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteSupplier(supplier)}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-12">
              <User className="w-12 h-12 text-slate-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-2">{texts.noSuppliersYet}</h3>
              <p className="text-slate-500 dark:text-slate-400 mb-6">{texts.startByAdding}</p>
              <Button onClick={() => setShowSupplierForm(true)} className="bg-gradient-to-r from-blue-500 to-purple-600 text-white">
                <Plus className="w-4 h-4 mr-2" />
                {texts.addFirstSupplier}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Recent Invoices */}
      {invoices.length > 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="p-6 border-b border-slate-200 dark:border-slate-700 bg-gradient-to-r from-slate-50 to-blue-50 dark:from-slate-800 dark:to-slate-700">
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">{texts.paymentHistory}</h3>
            <p className="text-slate-600 dark:text-slate-400">
              {texts.getPlural(invoices.length, settings.language === 'ar' ? 'فاتورة' : 'invoice')}
            </p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-700">
                <tr>
                  <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.invoiceNumber}</th>
                  <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.supplier}</th>
                  <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.date}</th>
                  <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.total}</th>
                  <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.paid}</th>
                  <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.balance}</th>
                  <th className="text-left p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.image}</th>
                  <th className="text-right p-4 font-semibold text-slate-700 dark:text-slate-300">{texts.actions}</th>
                </tr>
              </thead>
              <tbody>
                {invoices.slice(-10).reverse().map((invoice) => (
                  <tr key={invoice.id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                    <td className="p-4 font-medium text-slate-800 dark:text-slate-200">
                      {settings.language === 'ar' ? `${texts.invoiceHash}${invoice.invoiceNumber}` : `${texts.invoiceHash}${invoice.invoiceNumber}`}
                    </td>
                    <td className="p-4 text-slate-800 dark:text-slate-200">{invoice.supplierName}</td>
                    <td className="p-4 text-slate-600 dark:text-slate-400">
                      {formatDate(invoice.invoiceDate)}
                    </td>
                    <td className="p-4 font-semibold text-slate-800 dark:text-slate-200">
                      ${invoice.totalAmount.toFixed(2)}
                    </td>
                    <td className="p-4 font-semibold text-green-600 dark:text-green-400">
                      ${invoice.paidAmount.toFixed(2)}
                    </td>
                    <td className="p-4">
                      <span className={`font-semibold ${invoice.remainingBalance > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                        ${invoice.remainingBalance.toFixed(2)}
                      </span>
                    </td>
                    <td className="p-4">
                      {invoice.invoiceImage && (
                        <img 
                          src={invoice.invoiceImage} 
                          alt="Invoice" 
                          className="w-12 h-12 object-cover rounded-lg cursor-pointer hover:scale-105 transition-transform"
                          onClick={() => window.open(invoice.invoiceImage, '_blank')}
                        />
                      )}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-end gap-2">
                        {invoice.remainingBalance > 0 && (
                          <Button
                            onClick={() => handleQuickPay(invoice)}
                            className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
                          >
                            <DollarSign className="w-4 h-4 mr-2" />
                            {texts.payInvoice}
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteInvoice(invoice)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Invoice List with Payment History */}
      <div className="space-y-6">
        {invoices.map(invoice => {
          const invoicePayments = getInvoicePayments(invoice.id);
          const supplier = suppliers.find(s => s.id === invoice.supplierId);
          
          return (
            <Card key={invoice.id} className="shadow-lg">
              <CardHeader className="bg-gradient-to-r from-slate-50 to-blue-50 dark:from-slate-800 dark:to-slate-700">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-2xl font-bold text-slate-800 dark:text-slate-200">
                      Invoice #{invoice.invoiceNumber}
                    </CardTitle>
                    <p className="text-base font-medium text-slate-600 dark:text-slate-400 mt-1">
                      {invoice.supplierName} - {formatDate(invoice.invoiceDate)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-slate-800 dark:text-slate-200">
                      ${invoice.totalAmount.toFixed(2)}
                    </p>
                    <div className="flex gap-2 items-center mt-1">
                      <Badge variant={invoice.remainingBalance === 0 ? "secondary" : "destructive"}>
                        {invoice.remainingBalance === 0 ? texts.paidStatus : texts.pending}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="divide-y divide-slate-200 dark:divide-slate-700">
                <div className="py-4">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{texts.paidAmount}</p>
                      <p className="text-lg font-semibold text-green-600 dark:text-green-400">
                        ${invoice.paidAmount.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{texts.remainingBalance}</p>
                      <p className="text-lg font-semibold text-red-600 dark:text-red-400">
                        ${invoice.remainingBalance.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{texts.itemsDescription}</p>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{invoice.items}</p>
                    </div>
                    <div className="flex items-end justify-end">
                      {invoice.remainingBalance > 0 && (
                        <Button
                          onClick={() => handleQuickPay(invoice)}
                          className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
                        >
                          <DollarSign className="w-4 h-4 mr-2" />
                          {texts.payInvoice}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Payment History Section */}
                {invoicePayments.length > 0 && (
                  <div className="py-4">
                    <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-2">
                      <History className="w-4 h-4" />
                      {texts.paymentHistory}
                    </h4>
                    <div className="space-y-3">
                      {invoicePayments.map(payment => {
                        const datetime = formatDateTime(payment.timestamp);
                        return (
                          <div
                            key={payment.id}
                            className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-medium text-slate-800 dark:text-slate-200">
                                  ${payment.amount.toFixed(2)}
                                </p>
                                <Badge variant="outline">
                                  {payment.paymentMethod.replace('_', ' ').toUpperCase()}
                                </Badge>
                              </div>
                              {payment.referenceNumber && (
                                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                  {texts.ref} {payment.referenceNumber}
                                </p>
                              )}
                              {payment.notes && (
                                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                  {texts.note} {payment.notes}
                                </p>
                              )}
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                {datetime.date}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {datetime.time}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Payment Form Dialog */}
      <Dialog open={showPaymentForm} onOpenChange={setShowPaymentForm}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{texts.processPayment}</DialogTitle>
            {selectedInvoice && (
              <div className="text-sm text-slate-500 dark:text-slate-400">
                Invoice #{selectedInvoice.invoiceNumber} - {selectedInvoice.supplierName}
              </div>
            )}
          </DialogHeader>
          <form onSubmit={handlePaymentSubmit} className="space-y-4">
            <div>
              <Label htmlFor="payment-amount">{texts.paymentAmount}</Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-2.5 h-5 w-5 text-slate-500" />
                <Input
                  id="payment-amount"
                  type="number"
                  placeholder="0.00"
                  step="0.01"
                  min="0.01"
                  max={selectedInvoice?.remainingBalance}
                  value={paymentForm.amount}
                  onChange={e => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                  className="pl-10"
                  required
                />
              </div>
              {selectedInvoice && (
                <div className="mt-1 flex justify-between text-sm">
                  <span className="text-slate-500">{texts.remainingBalance}:</span>
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    ${selectedInvoice.remainingBalance.toFixed(2)}
                  </span>
                </div>
              )}
            </div>

            <div>
              <Label htmlFor="payment-method">{texts.paymentMethod}</Label>
              <Select
                value={paymentForm.paymentMethod}
                onValueChange={value => setPaymentForm({ ...paymentForm, paymentMethod: value as any })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={texts.paymentMethod} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">{texts.cash}</SelectItem>
                  <SelectItem value="bank_transfer">{texts.bankTransfer}</SelectItem>
                  <SelectItem value="check">{texts.check}</SelectItem>
                  <SelectItem value="other">{texts.other}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {paymentForm.paymentMethod !== 'cash' && (
              <div>
                <Label htmlFor="reference-number">{texts.referenceNumber}</Label>
                <Input
                  id="reference-number"
                  type="text"
                  placeholder={texts.referenceNumber}
                  value={paymentForm.referenceNumber}
                  onChange={e => setPaymentForm({ ...paymentForm, referenceNumber: e.target.value })}
                />
              </div>
            )}

            <div>
              <Label htmlFor="payment-date">{texts.paymentDate}</Label>
              <Input
                id="payment-date"
                type="date"
                value={paymentForm.date}
                onChange={e => setPaymentForm({ ...paymentForm, date: e.target.value })}
                required
              />
              {paymentForm.date && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {formatDate(new Date(paymentForm.date))}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="payment-notes">{texts.addPaymentNotes}</Label>
              <Textarea
                id="payment-notes"
                placeholder={texts.addPaymentNotes}
                value={paymentForm.notes}
                onChange={e => setPaymentForm({ ...paymentForm, notes: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setShowPaymentForm(false)}>
                {texts.cancel}
              </Button>
              <Button 
                type="submit" 
                className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
              >
                {texts.processPayment}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Supplier Dialog */}
      <AlertDialog 
        open={supplierToDelete !== null} 
        onOpenChange={(open) => !open && setSupplierToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{texts.deleteSupplier}</AlertDialogTitle>
            <AlertDialogDescription>
              {texts.deleteSupplierConfirm}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setSupplierToDelete(null)}>
              {texts.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteSupplier}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {texts.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Invoice Dialog */}
      <AlertDialog 
        open={invoiceToDelete !== null} 
        onOpenChange={(open) => !open && setInvoiceToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{texts.deleteInvoice}</AlertDialogTitle>
            <AlertDialogDescription>
              {texts.deleteInvoiceConfirm}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setInvoiceToDelete(null)}>
              {texts.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteInvoice}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {texts.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

import { useState } from 'react';
import { Users, DollarSign, CreditCard, CheckCircle, Search, Calendar, Phone, User, Plus, UserPlus, X, Save, AlertTriangle } from 'lucide-react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { formatDate } from '@/lib/utils';

interface Debtor {
  id: string;
  name: string;
  totalDebt: number;
  sales: string[];
  payments: Payment[];
}

interface Payment {
  id: string;
  amount: number;
  date: string;
  type: 'full' | 'partial';
}

interface Sale {
  id: string;
  productName: string;
  total: number;
  date: string;
  isCredit: boolean;
  debtorName?: string;
}

export const Debtors = () => {
  const [debtors, setDebtors] = useLocalStorage<Debtor[]>('debtors', []);
  const [sales] = useLocalStorage<Sale[]>('sales', []);
  const [selectedDebtor, setSelectedDebtor] = useState<Debtor | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [settings] = useLocalStorage('settings', { language: 'en' });

  const texts = {
    // Page Header
    title: settings.language === 'ar' ? 'إدارة المدينين' : 'Debtors Management',
    subtitle: settings.language === 'ar' ? 'تتبع وإدارة مدفوعات العملاء المدينين' : 'Track and manage customer credit payments',
    
    // Stats Cards
    totalCreditSales: settings.language === 'ar' ? 'إجمالي المبيعات بالدين' : 'Total Credit Sales',
    transactions: settings.language === 'ar' ? 'معاملة' : 'transactions',
    amountPaid: settings.language === 'ar' ? 'المبلغ المدفوع' : 'Amount Paid',
    totalPaymentsReceived: settings.language === 'ar' ? 'إجمالي المدفوعات المستلمة' : 'Total payments received',
    outstandingDebt: settings.language === 'ar' ? 'الدين المستحق' : 'Outstanding Debt',
    activeDebtors: settings.language === 'ar' ? 'مدين نشط' : 'active debtors',

    // Debtors List
    activeDebtorsTitle: settings.language === 'ar' ? 'المدينون النشطون' : 'Active Debtors',
    searchDebtors: settings.language === 'ar' ? 'بحث عن المدينين...' : 'Search debtors...',
    noDebtorsFound: settings.language === 'ar' ? 'لم يتم العثور على مدينين' : 'No debtors found',
    noActiveDebtors: settings.language === 'ar' ? 'لا يوجد مدينون نشطون' : 'No active debtors',
    transactionsCount: settings.language === 'ar' ? 'معاملة' : 'transactions',
    paid: settings.language === 'ar' ? 'مدفوع' : 'Paid',
    outstanding: settings.language === 'ar' ? 'مستحق' : 'Outstanding',

    // Payment Processing
    processPayment: settings.language === 'ar' ? 'معالجة الدفع' : 'Process Payment',
    selectDebtor: settings.language === 'ar' ? 'اختر مديناً' : 'Select a Debtor',
    selectDebtorDesc: settings.language === 'ar' ? 'اختر مديناً من القائمة لمعالجة الدفع' : 'Choose a debtor from the list to process payment',
    outstandingDebtAmount: settings.language === 'ar' ? 'الدين المستحق' : 'Outstanding Debt',
    paymentAmount: settings.language === 'ar' ? 'مبلغ الدفع' : 'Payment Amount',
    enterPaymentAmount: settings.language === 'ar' ? 'أدخل مبلغ الدفع' : 'Enter payment amount',
    maximum: settings.language === 'ar' ? 'الحد الأقصى' : 'Maximum',
    partialPayment: settings.language === 'ar' ? 'دفع جزئي' : 'Partial Payment',
    fullPayment: settings.language === 'ar' ? 'دفع كامل' : 'Full Payment',
    processing: settings.language === 'ar' ? 'جاري المعالجة...' : 'Processing...',

    // Credit Sales History
    creditSalesHistory: settings.language === 'ar' ? 'سجل المبيعات بالدين' : 'Credit Sales History',
    noSalesFound: settings.language === 'ar' ? 'لم يتم العثور على مبيعات' : 'No sales found',

    // Payment History
    paymentHistory: settings.language === 'ar' ? 'سجل المدفوعات' : 'Payment History',
    fullPaymentText: settings.language === 'ar' ? 'دفع كامل' : 'Full Payment',
    partialPaymentText: settings.language === 'ar' ? 'دفع جزئي' : 'Partial Payment',

    // Alert Messages
    invalidAmount: settings.language === 'ar' ? 'مبلغ غير صالح' : 'Invalid Amount',
    enterValidAmount: settings.language === 'ar' ? 'الرجاء إدخال مبلغ صالح للدفع.' : 'Please enter a valid payment amount.',
    ok: settings.language === 'ar' ? 'موافق' : 'OK',

    // Additional translations
    currency: settings.language === 'ar' ? 'د.ك' : '$',
    today: settings.language === 'ar' ? 'اليوم' : 'today',
    debtorDetails: settings.language === 'ar' ? 'تفاصيل المدين' : 'Debtor Details',
    paymentDetails: settings.language === 'ar' ? 'تفاصيل الدفع' : 'Payment Details',
    date: settings.language === 'ar' ? 'التاريخ' : 'Date',
    time: settings.language === 'ar' ? 'الوقت' : 'Time',
    amount: settings.language === 'ar' ? 'المبلغ' : 'Amount',
    paymentType: settings.language === 'ar' ? 'نوع الدفع' : 'Payment Type',
    productName: settings.language === 'ar' ? 'اسم المنتج' : 'Product Name',
    saleDate: settings.language === 'ar' ? 'تاريخ البيع' : 'Sale Date',
    saleAmount: settings.language === 'ar' ? 'مبلغ البيع' : 'Sale Amount',
    remainingBalance: settings.language === 'ar' ? 'الرصيد المتبقي' : 'Remaining Balance',
    paymentStatus: settings.language === 'ar' ? 'حالة الدفع' : 'Payment Status',
    paymentDate: settings.language === 'ar' ? 'تاريخ الدفع' : 'Payment Date',
    totalAmount: settings.language === 'ar' ? 'المبلغ الإجمالي' : 'Total Amount',
    paidAmount: settings.language === 'ar' ? 'المبلغ المدفوع' : 'Paid Amount',
    remainingAmount: settings.language === 'ar' ? 'المبلغ المتبقي' : 'Remaining Amount',
    noPaymentHistory: settings.language === 'ar' ? 'لا يوجد سجل مدفوعات' : 'No payment history',
    paymentSuccessful: settings.language === 'ar' ? 'تم الدفع بنجاح' : 'Payment Successful',
    paymentFailed: settings.language === 'ar' ? 'فشل الدفع' : 'Payment Failed',
    tryAgain: settings.language === 'ar' ? 'حاول مرة أخرى' : 'Try Again',
    cancel: settings.language === 'ar' ? 'إلغاء' : 'Cancel',
    confirm: settings.language === 'ar' ? 'تأكيد' : 'Confirm',
    error: settings.language === 'ar' ? 'خطأ' : 'Error',
    success: settings.language === 'ar' ? 'نجاح' : 'Success',
  };

  const filteredDebtors = debtors.filter(debtor =>
    debtor.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalCreditSales = sales
    .filter(sale => sale.isCredit)
    .reduce((sum, sale) => sum + sale.total, 0);

  const totalPaid = debtors.reduce((sum, debtor) => 
    sum + (debtor.payments?.reduce((pSum, payment) => pSum + payment.amount, 0) || 0), 0
  );

  const totalOutstanding = debtors.reduce((sum, debtor) => sum + debtor.totalDebt, 0);

  const showAlertDialog = (title: string, message: string) => {
    setAlertTitle(settings.language === 'ar' ? 'تنبيه' : title);
    setAlertMessage(settings.language === 'ar' ? message : message);
    setShowAlert(true);
  };

  const handlePayment = async (type: 'full' | 'partial') => {
    if (!selectedDebtor) return;

    const amount = type === 'full' ? selectedDebtor.totalDebt : parseFloat(paymentAmount);
    
    if (amount <= 0 || amount > selectedDebtor.totalDebt) {
      showAlertDialog(texts.invalidAmount, texts.enterValidAmount);
      return;
    }

    setIsProcessing(true);

    try {
      const payment: Payment = {
        id: Date.now().toString(),
        amount,
        date: new Date().toISOString(),
        type,
      };

      const updatedDebtor = {
        ...selectedDebtor,
        totalDebt: selectedDebtor.totalDebt - amount,
        payments: [...(selectedDebtor.payments || []), payment],
      };

      setDebtors(debtors.map(d => 
        d.id === selectedDebtor.id ? updatedDebtor : d
      ).filter(d => d.totalDebt > 0)); // Remove debtors with 0 debt

      setSelectedDebtor(null);
      setPaymentAmount('');
    } catch (error) {
      console.error('Error processing payment:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const getDebtorSales = (debtor: Debtor) => {
    return sales.filter(sale => 
      sale.isCredit && 
      sale.debtorName?.toLowerCase() === debtor.name.toLowerCase()
    );
  };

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

  const alertTexts = {
    alert: settings.language === 'ar' ? 'تنبيه' : 'Alert',
    error: settings.language === 'ar' ? 'خطأ' : 'Error',
    success: settings.language === 'ar' ? 'نجاح' : 'Success',
    ok: settings.language === 'ar' ? 'موافق' : 'OK',
    paymentSuccess: settings.language === 'ar' ? 'تم تسجيل الدفعة بنجاح' : 'Payment recorded successfully',
    paymentFailed: settings.language === 'ar' ? 'فشل تسجيل الدفعة' : 'Payment recording failed',
    invalidAmount: settings.language === 'ar' ? 'الرجاء إدخال مبلغ صحيح' : 'Please enter a valid amount',
    amountExceedsDebt: settings.language === 'ar' ? 'المبلغ المدخل يتجاوز الدين المتبقي' : 'Amount exceeds remaining debt',
  };

  return (
    <>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              {texts.title}
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mt-2">
              {texts.subtitle}
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title={texts.totalCreditSales}
            value={`$${totalCreditSales.toFixed(2)}`}
            icon={CreditCard}
            color="from-blue-500 to-blue-600"
            subtitle={`${sales.filter(s => s.isCredit).length} ${texts.transactions}`}
          />
          <StatCard
            title={texts.amountPaid}
            value={`$${totalPaid.toFixed(2)}`}
            icon={CheckCircle}
            color="from-green-500 to-green-600"
            subtitle={texts.totalPaymentsReceived}
          />
          <StatCard
            title={texts.outstandingDebt}
            value={`$${totalOutstanding.toFixed(2)}`}
            icon={DollarSign}
            color="from-red-500 to-red-600"
            subtitle={`${debtors.length} ${texts.activeDebtors}`}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Debtors List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600">
                  <Users className="w-5 h-5 text-white" />
                </div>
                {texts.activeDebtorsTitle} ({filteredDebtors.length})
              </CardTitle>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <Input
                  placeholder={texts.searchDebtors}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {filteredDebtors.map((debtor) => (
                  <div
                    key={debtor.id}
                    onClick={() => setSelectedDebtor(debtor)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all duration-200 hover:shadow-md ${
                      selectedDebtor?.id === debtor.id
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 shadow-md'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-slate-400 to-slate-500 rounded-full flex items-center justify-center">
                          <User className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-slate-800 dark:text-slate-200">
                            {debtor.name}
                          </h4>
                          <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <CreditCard className="w-3 h-3" />
                            {debtor.sales?.length || 0} {texts.transactionsCount}
                          </p>
                          <p className="text-sm text-green-600 dark:text-green-400 flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            {texts.paid}: ${(debtor.payments?.reduce((sum, p) => sum + p.amount, 0) || 0).toFixed(2)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-red-600 dark:text-red-400">
                          ${debtor.totalDebt.toFixed(2)}
                        </p>
                        <Badge variant="destructive" className="text-xs">
                          {texts.outstanding}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
                
                {filteredDebtors.length === 0 && (
                  <div className="text-center py-8">
                    <Users className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                    <p className="text-slate-500 dark:text-slate-400">
                      {searchTerm ? texts.noDebtorsFound : texts.noActiveDebtors}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Payment Processing */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-gradient-to-br from-green-500 to-green-600">
                  <DollarSign className="w-5 h-5 text-white" />
                </div>
                {texts.processPayment}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {selectedDebtor ? (
                <div className="space-y-6">
                  <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                        <User className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-slate-800 dark:text-slate-200">
                          {selectedDebtor.name}
                        </h4>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          {texts.outstandingDebtAmount}: ${selectedDebtor.totalDebt.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="paymentAmount" className="font-semibold">
                      {texts.paymentAmount}
                    </Label>
                    <Input
                      id="paymentAmount"
                      type="number"
                      step="0.01"
                      max={selectedDebtor.totalDebt}
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                      placeholder={texts.enterPaymentAmount}
                      className="mt-2"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      {texts.maximum}: ${selectedDebtor.totalDebt.toFixed(2)}
                    </p>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      onClick={() => handlePayment('partial')}
                      disabled={!paymentAmount || parseFloat(paymentAmount) <= 0 || isProcessing}
                      className="flex-1"
                      variant="outline"
                    >
                      {isProcessing ? (
                        <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin mr-2" />
                      ) : null}
                      {texts.partialPayment}
                    </Button>
                    <Button
                      onClick={() => handlePayment('full')}
                      disabled={isProcessing}
                      className="flex-1 bg-green-600 hover:bg-green-700"
                    >
                      {isProcessing ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      ) : null}
                      {texts.fullPayment}
                    </Button>
                  </div>

                  {/* Debtor Sales History */}
                  <div className="border-t pt-4">
                    <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-2">
                      <CreditCard className="w-4 h-4" />
                      {texts.creditSalesHistory}
                    </h4>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {getDebtorSales(selectedDebtor).map((sale) => (
                        <div
                          key={sale.id}
                          className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg"
                        >
                          <div>
                            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                              {sale.productName}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {formatDate(new Date(sale.date))}
                            </p>
                          </div>
                          <p className="font-semibold text-slate-800 dark:text-slate-200">
                            ${sale.total.toFixed(2)}
                          </p>
                        </div>
                      ))}
                      {getDebtorSales(selectedDebtor).length === 0 && (
                        <p className="text-sm text-slate-500 text-center py-4">
                          {texts.noSalesFound}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Payment History */}
                  {selectedDebtor.payments && selectedDebtor.payments.length > 0 && (
                    <div className="border-t pt-4">
                      <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-2">
                        <CheckCircle className="w-4 h-4" />
                        {texts.paymentHistory}
                      </h4>
                      <div className="space-y-2 max-h-32 overflow-y-auto">
                        {selectedDebtor.payments.map((payment) => (
                          <div
                            key={payment.id}
                            className="flex justify-between items-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800"
                          >
                            <div>
                              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                {payment.type === 'full' ? texts.fullPaymentText : texts.partialPaymentText}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {formatDate(new Date(payment.date))}
                              </p>
                            </div>
                            <p className="font-semibold text-green-600 dark:text-green-400">
                              ${payment.amount.toFixed(2)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Users className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">
                    {texts.selectDebtor}
                  </h3>
                  <p className="text-slate-500 dark:text-slate-400">
                    {texts.selectDebtorDesc}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Alert Dialog */}
      <AlertDialog open={showAlert} onOpenChange={setShowAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{alertTitle}</AlertDialogTitle>
            <AlertDialogDescription>{alertMessage}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setShowAlert(false)}>
              {alertTexts.ok}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

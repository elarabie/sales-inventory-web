import React, { useState, useEffect } from "react";
import Navbar from '../components/Navbar';

interface Invoice {
  Invoice_No: string;
  Invoice_Date: string;
  Customer_Name: string;
  Discount: number;
}

interface InvoiceItem {
  Invoice_No: string;
  Item_Name: string;
  Quantity: number;
  Unit_Price: number;
}

interface InvoicesPageProps {
  user: any;
  onLogout: () => void;
}

const InvoicesPage: React.FC<InvoicesPageProps> = ({ user, onLogout }) => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [invoiceItems, setInvoiceItems] = useState<InvoiceItem[]>([]);
  const [filterInvoiceNo, setFilterInvoiceNo] = useState("");
  const [filterCustomer, setFilterCustomer] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  const getApiBaseUrl = () => {
    if (import.meta.env.DEV) {
      return 'http://localhost:5000';
    }
    return '';
  };

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  };

  // تحميل البيانات من API
  useEffect(() => {
    fetchInvoices();
  }, [filterInvoiceNo, filterCustomer]);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const baseUrl = getApiBaseUrl();
      const response = await fetch(
        `${baseUrl}/api/invoices?invoice_no=${filterInvoiceNo}&customer=${filterCustomer}`,
        { headers: getAuthHeaders() }
      );
      
      if (!response.ok) {
        if (response.status === 401) {
          onLogout();
          return;
        }
        throw new Error(`خطأ في الخادم: ${response.status}`);
      }
      
      const data = await response.json();
      setInvoices(data.invoices);
      setInvoiceItems(data.invoiceItems);
    } catch (error) {
      console.error('Error fetching invoices:', error);
      setMessage('❌ فشل في تحميل البيانات من الخادم');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (user.role !== 'admin') {
      setMessage('❌ غير مسموح. تحتاج صلاحيات مدير لاستيراد البيانات.');
      return;
    }

    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      setMessage('⚠️ يرجى اختيار ملف Excel بصيغة .xlsx أو .xls');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setMessage('⚠️ حجم الملف كبير جداً. الحد الأقصى 10MB');
      return;
    }

    setUploading(true);
    setMessage('');

    try {
      const reader = new FileReader();
      
      reader.onload = async (event) => {
        try {
          const fileData = event.target?.result as string;
          const baseUrl = getApiBaseUrl();
          
          console.log('📤 بدء رفع الملف إلى:', `${baseUrl}/api/upload/invoices`);
          const response = await fetch(`${baseUrl}/api/upload/invoices`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ fileData }),
          });

          if (!response.ok) {
            if (response.status === 403) {
              throw new Error('غير مسموح. تحتاج صلاحيات مدير.');
            }
            const errorText = await response.text();
            console.error('❌ استجابة الخادم:', errorText);
            throw new Error(`خطأ في الخادم: ${response.status}`);
          }

          const result = await response.json();
          console.log('📥 استجابة الخادم:', result);

          if (result.success) {
            setMessage(`✅ ${result.message}`);
            setInvoices(result.invoices || []);
            setInvoiceItems(result.invoiceItems || []);
          } else {
            setMessage(`❌ ${result.error || 'فشل في استيراد البيانات'}`);
          }
        } catch (error) {
          console.error('❌ خطأ في الرفع:', error);
          setMessage(`❌ حدث خطأ: ${error.message}`);
        } finally {
          setUploading(false);
          e.target.value = '';
        }
      };

      reader.onerror = () => {
        setMessage('❌ خطأ في قراءة الملف');
        setUploading(false);
        e.target.value = '';
      };

      reader.readAsDataURL(file);
      
    } catch (error) {
      console.error('❌ خطأ غير متوقع:', error);
      setMessage('❌ حدث خطأ غير متوقع');
      setUploading(false);
      e.target.value = '';
    }
  };

  // تطبيق الفلترة
  const filteredInvoices = invoices.filter((inv) => {
    const matchInvoice = !filterInvoiceNo || String(inv.Invoice_No).includes(filterInvoiceNo);
    const matchCustomer = !filterCustomer || inv.Customer_Name.toLowerCase().includes(filterCustomer.toLowerCase());
    return matchInvoice && matchCustomer;
  });

  if (loading) {
    return (
      <div>
        <Navbar user={user} onLogout={onLogout} />
        <div className="p-8 bg-gray-50 min-h-screen flex items-center justify-center">
          <div className="text-xl">جاري تحميل الفواتير...</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar user={user} onLogout={onLogout} />
      <div className="p-8 bg-gray-50 min-h-screen">
        <h1 className="text-3xl font-bold mb-2 text-blue-700 text-center">
          📑 نظام إدارة الفواتير
        </h1>
        <p className="text-center text-gray-600 mb-6">
          مرحباً {user.name} - {user.role === 'admin' ? 'مدير النظام' : 'مستخدم مشاهدة'}
        </p>

        {message && (
          <div className={`mb-4 p-3 rounded text-center ${
            message.includes('✅') ? 'bg-green-100 text-green-700' : 
            message.includes('⚠️') ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
          }`}>
            {message}
          </div>
        )}

        <div className="flex flex-col md:flex-row gap-4 mb-6 items-center justify-center">
          {user.role === 'admin' && (
            <div className="relative">
              <label className={`px-4 py-2 rounded-lg shadow cursor-pointer transition ${
                uploading 
                  ? 'bg-gray-400 text-gray-200 cursor-not-allowed' 
                  : 'bg-green-600 text-white hover:bg-green-700'
              }`}>
                {uploading ? '⏳ جاري الرفع...' : '📤 استيراد من Excel'}
                <input
                  type="file"
                  accept=".xlsx, .xls"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>
          )}
          
          <input
            type="text"
            placeholder="🔍 فلترة برقم الفاتورة"
            value={filterInvoiceNo}
            onChange={(e) => setFilterInvoiceNo(e.target.value)}
            className="border border-gray-300 p-2 rounded-lg shadow-sm w-64"
          />
          <input
            type="text"
            placeholder="🔍 فلترة باسم العميل"
            value={filterCustomer}
            onChange={(e) => setFilterCustomer(e.target.value)}
            className="border border-gray-300 p-2 rounded-lg shadow-sm w-64"
          />
        </div>

        {user.role === 'admin' && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
            <h3 className="font-bold text-yellow-800 mb-2">📝 تنسيق ملف Excel المطلوب:</h3>
            <p className="text-sm text-yellow-700">• ورقة باسم <strong>Invoices</strong> تحتوي على: Invoice_No, Invoice_Date, Customer_Name, Discount</p>
            <p className="text-sm text-yellow-700">• ورقة باسم <strong>Invoice_Items</strong> تحتوي على: Invoice_No, Item_Name, Quantity, Unit_Price</p>
          </div>
        )}

        {user.role !== 'admin' && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <p className="text-blue-700 text-center">
              👀 أنت تستخدم النظام في وضع المشاهدة فقط. لا يمكنك استيراد البيانات.
            </p>
          </div>
        )}

        {filteredInvoices.length === 0 ? (
          <p className="text-center text-gray-500">⚠️ لا توجد فواتير مطابقة</p>
        ) : (
          filteredInvoices.map((inv) => {
            const items = invoiceItems.filter(
              (item) => item.Invoice_No === inv.Invoice_No
            );

            const totalQuantity = items.reduce((sum, i) => sum + (i.Quantity || 0), 0);
            const totalAmount = items.reduce((sum, i) => sum + (i.Quantity * i.Unit_Price || 0), 0);
            const discountedAmount = totalAmount - totalAmount * ((inv.Discount || 0) / 100);

            return (
              <div key={inv.Invoice_No} className="border rounded-lg p-6 shadow-lg bg-white mb-8 transition hover:shadow-2xl">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 text-sm">
                  <p><strong>رقم الفاتورة:</strong> {inv.Invoice_No}</p>
                  <p><strong>التاريخ:</strong> {inv.Invoice_Date}</p>
                  <p><strong>العميل:</strong> {inv.Customer_Name}</p>
                  <p><strong>الخصم:</strong> {inv.Discount}%</p>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full border border-gray-300 text-sm">
                    <thead className="bg-blue-100 text-blue-900">
                      <tr>
                        <th className="border p-2">اسم الصنف</th>
                        <th className="border p-2">الكمية</th>
                        <th className="border p-2">سعر الوحدة</th>
                        <th className="border p-2">الإجمالي</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((i, idx) => (
                        <tr key={idx} className="hover:bg-gray-50">
                          <td className="border p-2">{i.Item_Name}</td>
                          <td className="border p-2 text-center">{i.Quantity}</td>
                          <td className="border p-2 text-right">{i.Unit_Price.toFixed(2)}</td>
                          <td className="border p-2 text-right">{(i.Quantity * i.Unit_Price).toFixed(2)}</td>
                        </tr>
                      ))}

                      <tr className="bg-gray-100 font-bold">
                        <td className="border p-2 text-right">الإجماليات:</td>
                        <td className="border p-2 text-center">{totalQuantity}</td>
                        <td className="border p-2"></td>
                        <td className="border p-2 text-right">{totalAmount.toFixed(2)}</td>
                      </tr>

                      <tr className="bg-green-100 font-bold">
                        <td className="border p-2 text-right">بعد الخصم:</td>
                        <td className="border p-2"></td>
                        <td className="border p-2"></td>
                        <td className="border p-2 text-right">{discountedAmount.toFixed(2)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default InvoicesPage;
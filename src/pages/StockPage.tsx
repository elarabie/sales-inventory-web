import React, { useState, useEffect } from "react";
import Navbar from '../components/Navbar';

interface StockRow {
  Item_Code: string;
  Item_Name: string;
  Color: string;
  Supplier: string;
  Opening_Balance: number;
  Issued: number;
  Closing_Balance: number;
  Notes: string;
}

interface StockPageProps {
  user: any;
  onLogout: () => void;
}

const StockPage: React.FC<StockPageProps> = ({ user, onLogout }) => {
  const [stockData, setStockData] = useState<StockRow[]>([]);
  const [filterCode, setFilterCode] = useState("");
  const [filterName, setFilterName] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  // 🔧 دالة للحصول على عنوان الـAPI الأساسي
  const getApiBaseUrl = () => {
    if (import.meta.env.DEV) {
      return 'http://localhost:5000';
    }
    return '';
  };

  // 🔧 دالة للحصول على رؤوس المصادقة
  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  };

  // تحميل البيانات من API
  useEffect(() => {
    fetchStock();
  }, [filterCode, filterName]);

  const fetchStock = async () => {
    try {
      setLoading(true);
      const baseUrl = getApiBaseUrl();
      const response = await fetch(
        `${baseUrl}/api/stock?item_code=${filterCode}&item_name=${filterName}`,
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
      setStockData(data.stock || []);
    } catch (error) {
      console.error('Error fetching stock data:', error);
      setMessage('❌ فشل في تحميل البيانات من الخادم');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    // 🔧 التحقق من صلاحية المستخدم أولاً
    if (user.role !== 'admin') {
      setMessage('❌ غير مسموح. تحتاج صلاحيات مدير لاستيراد البيانات.');
      return;
    }

    const file = e.target.files?.[0];
    if (!file) return;

    // التحقق من نوع الملف
    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      setMessage('⚠️ يرجى اختيار ملف Excel بصيغة .xlsx أو .xls');
      return;
    }

    // التحقق من حجم الملف (10MB كحد أقصى)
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
          
          console.log('📤 بدء رفع ملف المخزون إلى:', `${baseUrl}/api/upload/stock`);
          const response = await fetch(`${baseUrl}/api/upload/stock`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ fileData }),
          });

          // التحقق من حالة الاستجابة أولاً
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
            setStockData(result.stock || []);
          } else {
            setMessage(`❌ ${result.error || 'فشل في استيراد البيانات'}`);
          }
        } catch (error) {
          console.error('❌ خطأ في الرفع:', error);
          setMessage(`❌ حدث خطأ: ${error.message}`);
        } finally {
          setUploading(false);
          // إعادة تعيين حقل الرفع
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

  // 🔧 دالة لاختبار اتصال الرفع
  const testUploadConnection = async () => {
    try {
      const baseUrl = getApiBaseUrl();
      const response = await fetch(`${baseUrl}/api/test-upload`, {
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`خطأ في الخادم: ${response.status}`);
      }
      
      const result = await response.json();
      console.log('✅ اختبار الاتصال:', result);
      setMessage('✅ اتصال الخادم يعمل بشكل صحيح');
    } catch (error) {
      console.error('❌ اختبار الاتصال فشل:', error);
      setMessage(`❌ لا يمكن الاتصال بالخادم: ${error.message}`);
    }
  };

  const filteredData = stockData.filter(
    (row) =>
      row.Item_Code.toLowerCase().includes(filterCode.toLowerCase()) &&
      row.Item_Name.toLowerCase().includes(filterName.toLowerCase())
  );

  if (loading) {
    return (
      <div>
        <Navbar user={user} onLogout={onLogout} />
        <div className="min-h-screen bg-gradient-to-br from-blue-100 via-white to-blue-50 p-8 flex items-center justify-center">
          <div className="text-xl">جاري تحميل بيانات المخزون...</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar user={user} onLogout={onLogout} />
      <div className="min-h-screen bg-gradient-to-br from-blue-100 via-white to-blue-50 p-8">
        {/* العنوان */}
        <h1 className="text-4xl font-extrabold mb-2 text-center text-blue-700 drop-shadow-md">
          📦 رصيد المخزون
        </h1>
        <p className="text-center text-gray-600 mb-8">
          مرحباً {user.name} - {user.role === 'admin' ? 'مدير النظام' : 'مستخدم مشاهدة'}
        </p>

        {/* 🔧 زر اختبار الاتصال */}
        {user.role === 'admin' && (
          <div className="flex justify-center mb-4">
            <button 
              onClick={testUploadConnection}
              className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition"
            >
              🔗 اختبار اتصال الخادم
            </button>
          </div>
        )}

        {message && (
          <div className={`mb-4 p-3 rounded text-center ${
            message.includes('✅') ? 'bg-green-100 text-green-700' : 
            message.includes('⚠️') ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
          }`}>
            {message}
          </div>
        )}

        {/* رفع ملف وفلترة */}
        <div className="flex flex-col md:flex-row justify-center gap-4 mb-8">
          {/* 🔧 إخفاء زر الاستيراد للمشاهدين */}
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
            placeholder="🔍 فلترة برمز الصنف"
            value={filterCode}
            onChange={(e) => setFilterCode(e.target.value)}
            className="border p-3 rounded-lg w-full md:w-1/3 shadow focus:ring-2 focus:ring-blue-400 outline-none"
          />
          <input
            type="text"
            placeholder="🔍 فلترة باسم الصنف"
            value={filterName}
            onChange={(e) => setFilterName(e.target.value)}
            className="border p-3 rounded-lg w-full md:w-1/3 shadow focus:ring-2 focus:ring-blue-400 outline-none"
          />
        </div>

        {/* 🔧 إظهار تنسيق الملف للمديرين فقط */}
        {user.role === 'admin' && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
            <h3 className="font-bold text-yellow-800 mb-2">📝 تنسيق ملف Excel المطلوب للمخزون:</h3>
            <p className="text-sm text-yellow-700">• يمكن أن تكون الأعمدة بالعربية أو الإنجليزية</p>
            <p className="text-sm text-yellow-700">• <strong>كود الصنف:</strong> Item_Code, كود الصنف, Item Code</p>
            <p className="text-sm text-yellow-700">• <strong>اسم الصنف:</strong> Item_Name, اسم الصنف, Item Name</p>
            <p className="text-sm text-yellow-700">• <strong>اللون:</strong> Color, اللون</p>
            <p className="text-sm text-yellow-700">• <strong>المورد:</strong> Supplier, المورد</p>
            <p className="text-sm text-yellow-700">• <strong>الرصيد الافتتاحي:</strong> Opening_Balance, الرصيد الافتتاحي, Opening Balance</p>
            <p className="text-sm text-yellow-700">• <strong>الصادر:</strong> Issued, الصادر, Issued</p>
            <p className="text-sm text-yellow-700">• <strong>الرصيد الختامي:</strong> Closing_Balance, الرصيد الختامي, Closing Balance</p>
            <p className="text-sm text-yellow-700">• <strong>ملاحظات:</strong> Notes, ملاحظات</p>
          </div>
        )}

        {/* 🔧 رسالة للمشاهدين */}
        {user.role !== 'admin' && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="text-center">
              <p className="text-blue-700 font-semibold mb-2">
                👀 أنت تستخدم النظام في وضع المشاهدة فقط
              </p>
              <p className="text-blue-600 text-sm">
                يمكنك تصفح بيانات المخزون والبحث فيها، ولكن لا يمكنك استيراد أو تعديل البيانات.
              </p>
            </div>
          </div>
        )}

        {/* جدول العرض */}
        {filteredData.length > 0 && (
          <div className="overflow-x-auto bg-white shadow-lg rounded-xl p-6">
            <table className="table-auto border-collapse border w-full text-center">
              <thead className="bg-gradient-to-r from-blue-600 to-blue-500 text-white">
                <tr>
                  <th className="border p-3">كود الصنف</th>
                  <th className="border p-3">اسم الصنف</th>
                  <th className="border p-3">اللون</th>
                  <th className="border p-3">المورد</th>
                  <th className="border p-3">الرصيد الافتتاحي</th>
                  <th className="border p-3">الصادر</th>
                  <th className="border p-3">الرصيد الختامي</th>
                  <th className="border p-3">ملاحظات</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((row, idx) => (
                  <tr
                    key={idx}
                    className={`hover:bg-blue-50 transition ${
                      idx % 2 === 0 ? "bg-gray-50" : "bg-white"
                    }`}
                  >
                    <td className="border p-3 text-blue-700 font-bold">{row.Item_Code}</td>
                    <td className="border p-3">{row.Item_Name}</td>
                    <td className="border p-3">{row.Color}</td>
                    <td className="border p-3">{row.Supplier}</td>
                    <td className="border p-3 text-gray-700">
                      {row.Opening_Balance}
                    </td>
                    <td className="border p-3 text-red-600">
                      {row.Issued}
                    </td>
                    <td className="border p-3 text-green-600 font-bold">
                      {row.Closing_Balance}
                    </td>
                    <td className="border p-3 text-gray-600 italic">
                      {row.Notes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {/* إحصائيات */}
            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                <div>
                  <span className="font-bold text-blue-700">إجمالي الأصناف:</span>
                  <span className="mr-2 font-bold">{filteredData.length}</span>
                </div>
                <div>
                  <span className="font-bold text-green-700">إجمالي الرصيد الختامي:</span>
                  <span className="mr-2 font-bold">
                    {filteredData.reduce((sum, item) => sum + item.Closing_Balance, 0)}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-red-700">إجمالي الصادر:</span>
                  <span className="mr-2 font-bold">
                    {filteredData.reduce((sum, item) => sum + item.Issued, 0)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {stockData.length > 0 && filteredData.length === 0 && (
          <p className="text-center text-gray-500 mt-6">
            ❌ لا توجد أصناف مطابقة للبحث.
          </p>
        )}

        {stockData.length === 0 && (
          <div className="text-center text-gray-500 mt-8">
            <p className="text-lg">📊 لا توجد بيانات مخزون</p>
            <p className="text-sm mt-2">
              {user.role === 'admin' 
                ? 'يمكنك رفع ملف Excel لاستيراد البيانات' 
                : 'لا توجد بيانات مخزون متاحة حاليًا'
              }
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default StockPage;
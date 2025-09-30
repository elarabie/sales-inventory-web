import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';

interface DashboardStats {
  totalInvoices: number;
  totalSales: number;
  totalStockItems: number;
  userRole: string;
}

interface DashboardProps {
  user: any;
  onLogout: () => void;
}

export default function Dashboard({ user, onLogout }: DashboardProps) {
  const [stats, setStats] = useState<DashboardStats>({
    totalInvoices: 0,
    totalSales: 0,
    totalStockItems: 0,
    userRole: 'viewer'
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');
      
      const baseUrl = getApiBaseUrl();
      const response = await fetch(`${baseUrl}/api/dashboard`, {
        headers: getAuthHeaders()
      });

      if (!response.ok) {
        if (response.status === 401) {
          onLogout();
          return;
        }
        throw new Error(`خطأ في الخادم: ${response.status}`);
      }

      const data = await response.json();
      setStats({
        totalInvoices: data.totalInvoices || 0,
        totalSales: data.totalSales || 0,
        totalStockItems: data.totalStockItems || 0,
        userRole: data.userRole || 'viewer'
      });
      
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setError('❌ فشل في تحميل بيانات لوحة التحكم');
      // 🔧 تعيين قيم افتراضية في حالة الخطأ
      setStats({
        totalInvoices: 0,
        totalSales: 0,
        totalStockItems: 0,
        userRole: user?.role || 'viewer'
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div>
        <Navbar user={user} onLogout={onLogout} />
        <div className="p-8 bg-gray-50 min-h-screen flex items-center justify-center">
          <div className="text-xl">جاري تحميل لوحة التحكم...</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar user={user} onLogout={onLogout} />
      <div className="p-8 bg-gray-50 min-h-screen">
        <h2 className="text-3xl font-bold mb-2 text-gray-800">
          👋 أهلاً بك في لوحة التحكم
        </h2>
        <p className="text-gray-600 mb-8">
          مرحباً <strong>{user?.name}</strong> - {user?.role === 'admin' ? 'مدير النظام' : 'مستخدم مشاهدة'}
        </p>

        {error && (
          <div className="mb-6 p-4 bg-red-100 text-red-700 rounded-lg text-center">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-2xl shadow-md border-l-4 border-blue-500">
            <h3 className="text-lg font-semibold text-gray-600">عدد الفواتير</h3>
            <p className="text-3xl font-bold text-blue-600 mt-2">
              {stats.totalInvoices}
            </p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-md border-l-4 border-green-500">
            <h3 className="text-lg font-semibold text-gray-600">إجمالي المبيعات</h3>
            <p className="text-3xl font-bold text-green-600 mt-2">
              {stats.totalSales.toLocaleString()} $
            </p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-md border-l-4 border-purple-500">
            <h3 className="text-lg font-semibold text-gray-600">عدد أصناف المخزون</h3>
            <p className="text-3xl font-bold text-purple-600 mt-2">
              {stats.totalStockItems}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-md">
            <h3 className="text-xl font-bold mb-4 text-gray-800">📈 نظرة سريعة على النظام</h3>
            <div className="space-y-3 text-gray-600">
              <p className="flex items-center">
                <span className="w-2 h-2 bg-green-500 rounded-full ml-2"></span>
                النظام يعمل بشكل طبيعي
              </p>
              <p className="flex items-center">
                <span className="w-2 h-2 bg-blue-500 rounded-full ml-2"></span>
                جميع البيانات محدثة
              </p>
              <p className="flex items-center">
                <span className="w-2 h-2 bg-purple-500 rounded-full ml-2"></span>
                يمكنك تصفح الفواتير والمخزون
              </p>
              <p className="flex items-center">
                <span className="w-2 h-2 bg-yellow-500 rounded-full ml-2"></span>
                استخدم عوامل التصفية للبحث السريع
              </p>
              {user?.role === 'admin' && (
                <p className="flex items-center text-green-600 font-semibold">
                  <span className="w-2 h-2 bg-green-500 rounded-full ml-2"></span>
                  لديك صلاحيات كاملة لإدارة النظام
                </p>
              )}
              {user?.role !== 'admin' && (
                <p className="flex items-center text-blue-600 font-semibold">
                  <span className="w-2 h-2 bg-blue-500 rounded-full ml-2"></span>
                  أنت تستخدم النظام في وضع المشاهدة فقط
                </p>
              )}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-md">
            <h3 className="text-xl font-bold mb-4 text-gray-800">🔐 معلومات المستخدم</h3>
            <div className="space-y-3 text-gray-600">
              <div className="flex justify-between border-b pb-2">
                <span className="font-semibold">الاسم:</span>
                <span>{user?.name}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-semibold">اسم المستخدم:</span>
                <span>{user?.username}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-semibold">الدور:</span>
                <span className={`px-2 py-1 rounded text-sm ${
                  user?.role === 'admin' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
                }`}>
                  {user?.role === 'admin' ? 'مدير النظام' : 'مستخدم مشاهدة'}
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-semibold">الصلاحيات:</span>
                <span>
                  {user?.role === 'admin' ? 'كاملة' : 'مشاهدة فقط'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 🔄 زر إعادة التحميل */}
        <div className="mt-6 text-center">
          <button 
            onClick={fetchDashboardData}
            className="bg-gray-500 text-white px-6 py-2 rounded-lg hover:bg-gray-600 transition"
          >
            🔄 تحديث البيانات
          </button>
        </div>
      </div>
    </div>
  );
}
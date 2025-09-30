import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';

interface User {
  id: number;
  username: string;
  name: string;
  role: string;
  createdAt: string;
}

interface UsersManagementProps {
  user: any;
  onLogout: () => void;
}

const UsersManagement: React.FC<UsersManagementProps> = ({ user, onLogout }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState<number | null>(null);
  
  // حالة نموذج إضافة مستخدم
  const [newUser, setNewUser] = useState({
    username: '',
    password: '',
    name: '',
    role: 'viewer'
  });

  // حالة نموذج تغيير كلمة المرور
  const [newPassword, setNewPassword] = useState('');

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

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const baseUrl = getApiBaseUrl();
      const response = await fetch(`${baseUrl}/api/admin/users`, {
        headers: getAuthHeaders()
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          onLogout();
          return;
        }
        throw new Error(`خطأ في الخادم: ${response.status}`);
      }

      const result = await response.json();
      setUsers(result.users || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      setMessage('❌ فشل في تحميل قائمة المستخدمين');
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newUser.username || !newUser.password || !newUser.name) {
      setMessage('❌ جميع الحقول مطلوبة');
      return;
    }

    if (newUser.password.length < 4) {
      setMessage('❌ كلمة المرور يجب أن تكون 4 أحرف على الأقل');
      return;
    }

    try {
      const baseUrl = getApiBaseUrl();
      const response = await fetch(`${baseUrl}/api/admin/users`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(newUser),
      });

      const result = await response.json();

      if (result.success) {
        setMessage(`✅ ${result.message}`);
        setNewUser({ username: '', password: '', name: '', role: 'viewer' });
        setShowAddForm(false);
        fetchUsers();
      } else {
        setMessage(`❌ ${result.error}`);
      }
    } catch (error) {
      console.error('Error adding user:', error);
      setMessage('❌ فشل في إضافة المستخدم');
    }
  };

  const handleDeleteUser = async (userId: number, username: string) => {
    if (!confirm(`هل أنت متأكد من حذف المستخدم "${username}"؟`)) {
      return;
    }

    try {
      const baseUrl = getApiBaseUrl();
      const response = await fetch(`${baseUrl}/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      const result = await response.json();

      if (result.success) {
        setMessage(`✅ ${result.message}`);
        fetchUsers();
      } else {
        setMessage(`❌ ${result.error}`);
      }
    } catch (error) {
      console.error('Error deleting user:', error);
      setMessage('❌ فشل في حذف المستخدم');
    }
  };

  const handleChangePassword = async (userId: number) => {
    if (!newPassword) {
      setMessage('❌ كلمة المرور الجديدة مطلوبة');
      return;
    }

    if (newPassword.length < 4) {
      setMessage('❌ كلمة المرور يجب أن تكون 4 أحرف على الأقل');
      return;
    }

    try {
      const baseUrl = getApiBaseUrl();
      const response = await fetch(`${baseUrl}/api/admin/users/${userId}/password`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ newPassword }),
      });

      const result = await response.json();

      if (result.success) {
        setMessage(`✅ ${result.message}`);
        setNewPassword('');
        setShowPasswordForm(null);
      } else {
        setMessage(`❌ ${result.error}`);
      }
    } catch (error) {
      console.error('Error changing password:', error);
      setMessage('❌ فشل في تغيير كلمة المرور');
    }
  };

  if (loading) {
    return (
      <div>
        <Navbar user={user} onLogout={onLogout} />
        <div className="p-8 bg-gray-50 min-h-screen flex items-center justify-center">
          <div className="text-xl">جاري تحميل بيانات المستخدمين...</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar user={user} onLogout={onLogout} />
      <div className="p-8 bg-gray-50 min-h-screen">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold mb-2 text-blue-700 text-center">
            👥 إدارة المستخدمين
          </h1>
          <p className="text-center text-gray-600 mb-8">
            إدارة حسابات المستخدمين في النظام
          </p>

          {message && (
            <div className={`mb-6 p-4 rounded text-center ${
              message.includes('✅') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}>
              {message}
            </div>
          )}

          {/* بطاقة الإحصائيات */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white p-4 rounded-lg shadow text-center">
              <div className="text-2xl font-bold text-blue-600">{users.length}</div>
              <div className="text-gray-600">إجمالي المستخدمين</div>
            </div>
            <div className="bg-white p-4 rounded-lg shadow text-center">
              <div className="text-2xl font-bold text-green-600">
                {users.filter(u => u.role === 'admin').length}
              </div>
              <div className="text-gray-600">مديرين</div>
            </div>
            <div className="bg-white p-4 rounded-lg shadow text-center">
              <div className="text-2xl font-bold text-purple-600">
                {users.filter(u => u.role === 'viewer').length}
              </div>
              <div className="text-gray-600">مشاهدين</div>
            </div>
            <div className="bg-white p-4 rounded-lg shadow text-center">
              <button
                onClick={() => setShowAddForm(true)}
                className="w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition"
              >
                ➕ إضافة مستخدم
              </button>
            </div>
          </div>

          {/* نموذج إضافة مستخدم */}
          {showAddForm && (
            <div className="bg-white p-6 rounded-lg shadow-lg mb-8">
              <h2 className="text-xl font-bold mb-4 text-gray-800">إضافة مستخدم جديد</h2>
              <form onSubmit={handleAddUser} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-700 mb-2">الاسم الكامل</label>
                  <input
                    type="text"
                    value={newUser.name}
                    onChange={(e) => setNewUser({...newUser, name: e.target.value})}
                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-400"
                    placeholder="أدخل الاسم الكامل"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 mb-2">اسم المستخدم</label>
                  <input
                    type="text"
                    value={newUser.username}
                    onChange={(e) => setNewUser({...newUser, username: e.target.value})}
                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-400"
                    placeholder="أدخل اسم المستخدم"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 mb-2">كلمة المرور</label>
                  <input
                    type="password"
                    value={newUser.password}
                    onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-400"
                    placeholder="أدخل كلمة المرور"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 mb-2">الدور</label>
                  <select
                    value={newUser.role}
                    onChange={(e) => setNewUser({...newUser, role: e.target.value})}
                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-400"
                  >
                    <option value="viewer">مشاهد</option>
                    <option value="admin">مدير</option>
                  </select>
                </div>
                <div className="md:col-span-2 flex gap-4">
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition"
                  >
                    حفظ المستخدم
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="flex-1 bg-gray-500 text-white py-3 rounded-lg hover:bg-gray-600 transition"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* جدول المستخدمين */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    المستخدم
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الدور
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    تاريخ الإنشاء
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الإجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {users.map((userItem) => (
                  <tr key={userItem.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {userItem.name}
                        </div>
                        <div className="text-sm text-gray-500">
                          {userItem.username}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        userItem.role === 'admin' 
                          ? 'bg-red-100 text-red-800' 
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {userItem.role === 'admin' ? 'مدير' : 'مشاهد'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(userItem.createdAt).toLocaleDateString('ar-SA')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex gap-2">
                        <button
                          onClick={() => setShowPasswordForm(showPasswordForm === userItem.id ? null : userItem.id)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          🔑 كلمة المرور
                        </button>
                        {userItem.id !== user.id && (
                          <button
                            onClick={() => handleDeleteUser(userItem.id, userItem.name)}
                            className="text-red-600 hover:text-red-900"
                          >
                            🗑️ حذف
                          </button>
                        )}
                      </div>
                      
                      {/* نموذج تغيير كلمة المرور */}
                      {showPasswordForm === userItem.id && (
                        <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                          <div className="flex gap-2">
                            <input
                              type="password"
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              placeholder="كلمة المرور الجديدة"
                              className="flex-1 p-2 border rounded"
                            />
                            <button
                              onClick={() => handleChangePassword(userItem.id)}
                              className="bg-green-600 text-white px-3 py-2 rounded hover:bg-green-700"
                            >
                              حفظ
                            </button>
                            <button
                              onClick={() => setShowPasswordForm(null)}
                              className="bg-gray-500 text-white px-3 py-2 rounded hover:bg-gray-600"
                            >
                              إلغاء
                            </button>
                          </div>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {users.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              لا توجد مستخدمين في النظام
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UsersManagement;
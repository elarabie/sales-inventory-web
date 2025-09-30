import { Link } from 'react-router-dom'

interface NavbarProps {
  user: any;
  onLogout: () => void;
}

export default function Navbar({ user, onLogout }: NavbarProps) {
  return (
    <nav className="bg-blue-600 text-white shadow-lg">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-4 space-x-reverse">
            <Link to="/dashboard" className="text-xl font-bold">
              🏢 نظام الإدارة
            </Link>
            <div className="text-sm bg-blue-500 px-2 py-1 rounded">
              {user?.name} ({user?.role === 'admin' ? 'مدير' : 'مشاهد'})
            </div>
          </div>
          
          <div className="flex items-center space-x-6 space-x-reverse">
            <Link to="/dashboard" className="hover:text-blue-200 transition">
              📊 لوحة التحكم
            </Link>
            <Link to="/invoices" className="hover:text-blue-200 transition">
              📑 الفواتير
            </Link>
            <Link to="/stock" className="hover:text-blue-200 transition">
              📦 المخزون
            </Link>
            
            {/* 🔧 إظهار رابط إدارة المستخدمين للمديرين فقط */}
            {user?.role === 'admin' && (
              <Link to="/users" className="hover:text-blue-200 transition">
                👥 إدارة المستخدمين
              </Link>
            )}
            
            <button 
              onClick={onLogout}
              className="bg-red-500 hover:bg-red-600 px-4 py-2 rounded-lg transition"
            >
              تسجيل خروج
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}
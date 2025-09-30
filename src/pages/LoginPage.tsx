import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

interface LoginPageProps {
  onLogin: (user: any, token: string) => void
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const baseUrl = import.meta.env.DEV ? 'http://localhost:5000' : '';
      const response = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      })

      const result = await response.json()

      if (result.success) {
        localStorage.setItem('token', result.token)
        localStorage.setItem('user', JSON.stringify(result.user))
        onLogin(result.user, result.token)
        navigate('/dashboard')
      } else {
        setError(result.error || 'اسم المستخدم أو كلمة المرور غير صحيحة')
      }
    } catch (error) {
      setError('حدث خطأ في الاتصال بالخادم')
      console.error('Login error:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-200 via-white to-green-100">
      <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md">
        <h1 className="text-3xl font-bold text-center text-blue-700 mb-6">🔐 تسجيل الدخول</h1>

        {error && <div className="mb-4 text-red-600 text-center bg-red-100 p-3 rounded">{error}</div>}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block mb-1 text-gray-700">اسم المستخدم</label>
            <input 
              required 
              value={username} 
              onChange={e => setUsername(e.target.value)} 
              className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-transparent" 
              placeholder="أدخل اسم المستخدم" 
              disabled={loading}
            />
          </div>
          <div>
            <label className="block mb-1 text-gray-700">كلمة المرور</label>
            <input 
              required 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-transparent" 
              placeholder="أدخل كلمة المرور" 
              disabled={loading}
            />
          </div>
          <button 
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {loading ? 'جاري التسجيل...' : 'دخول'}
          </button>
        </form>

        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <h3 className="font-bold text-gray-700 mb-2">بيانات الدخول للتجربة:</h3>
          <div className="text-sm text-gray-600 space-y-1">
            <p><strong>مدير النظام:</strong> admin / 1234</p>
            <p><strong>مستخدم مشاهدة:</strong> viewer1 / view123</p>
            <p><strong>قسم المبيعات:</strong> sales / sales789</p>
          </div>
        </div>
      </div>
    </div>
  )
}
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { authService } from '@/lib/api'

export default function LoginPage() {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState({
    account: '',
    password: '',
  })
  const [errors, setErrors] = useState<{ account?: string; password?: string }>({})
  const [isLoading, setIsLoading] = useState(false)

  const handleInputChange = (field: 'account' | 'password', value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  const validateForm = (): boolean => {
    const newErrors: { account?: string; password?: string } = {}

    if (!formData.account.trim()) {
      newErrors.account = 'Vui lòng nhập tài khoản'
    }

    if (!formData.password.trim()) {
      newErrors.password = 'Vui lòng nhập mật khẩu'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setIsLoading(true)

    try {
      const res = await authService.login({
        username: formData.account.trim(),
        password: formData.password,
      })

      const token =
        res.data?.accessToken ??
        res.data?.access_token ??
        res.data?.token ??
        res.data?.data?.accessToken ??
        res.data?.data?.token

      if (!token) {
        throw new Error('Không nhận được access token từ API')
      }

      // Lưu vào localStorage (cho API requests)
      localStorage.setItem('admin_token', String(token))
      
      // Lưu vào cookies (cho middleware) - QUAN TRỌNG!
      document.cookie = `admin_token=${token}; path=/; max-age=${60 * 60 * 24 * 7}` // 7 ngày

      // Redirect về overview
      router.push('/overview')
    } catch (error) {
      console.error('Login error:', error)
      setErrors({ password: 'Tài khoản hoặc mật khẩu không đúng' })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-orange-50 to-white px-4">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-primary-500 rounded-lg flex items-center justify-center mx-auto mb-4">
          <ShieldCheck size={32} className="text-white" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Đăng nhập quản trị
        </h1>
        <p className="text-gray-600">
          Hệ thống quản lý nhà hàng
        </p>
      </div>

      {/* Login Form */}
      <div className="w-full max-w-md bg-white rounded-lg shadow-lg p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Account Field */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tài khoản
            </label>
            <input
              type="text"
              value={formData.account}
              onChange={(e) => handleInputChange('account', e.target.value)}
              placeholder="Nhập tài khoản quản trị"
              className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                errors.account ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            {errors.account && (
              <p className="mt-1 text-sm text-red-500">{errors.account}</p>
            )}
          </div>

          {/* Password Field */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Mật khẩu
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                placeholder="Nhập mật khẩu"
                className={`w-full px-4 py-3 pr-12 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                  errors.password ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-sm text-red-500">{errors.password}</p>
            )}
          </div>

          {/* Login Button */}
          <button
            type="submit"
            disabled={isLoading}
            style={{
              width: '100%',
              padding: '12px',
              backgroundColor: isLoading ? '#fb923c' : '#f97316',
              color: 'white',
              borderRadius: '8px',
              border: 'none',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              fontSize: '16px',
              fontWeight: '500',
              transition: 'background-color 0.2s'
            }}
            onMouseEnter={(e) => {
              if (!isLoading) {
                e.currentTarget.style.backgroundColor = '#ea580c'
              }
            }}
            onMouseLeave={(e) => {
              if (!isLoading) {
                e.currentTarget.style.backgroundColor = '#f97316'
              }
            }}
          >
            {isLoading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>
      </div>

      {/* Footer */}
      <div className="mt-8 text-center">
        <p className="text-sm text-gray-600">
          © 2025 Hệ thống quản lý nhà hàng
        </p>
      </div>
    </div>
  )
}
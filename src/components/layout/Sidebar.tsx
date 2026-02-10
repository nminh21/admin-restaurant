'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { 
  LayoutDashboard, 
  Users, 
  UtensilsCrossed, 
  Grid3x3, 
  BarChart3,
  LogOut,
  Coffee,
  User
} from 'lucide-react'
import { cn } from '@/lib/utils'
import ConfirmLogoutModal from '@/components/ui/ConfirmLogoutModal'

interface MenuItem {
  label: string
  icon: React.ReactNode
  href: string
}

const menuItems: MenuItem[] = [
  {
    label: 'Tổng quan',
    icon: <LayoutDashboard size={20} />,
    href: '/overview'
  },
  {
    label: 'Nhân viên',
    icon: <Users size={20} />,
    href: '/staff'
  },
  {
    label: 'Thực đơn',
    icon: <UtensilsCrossed size={20} />,
    href: '/menu'
  },
  {
    label: 'Sơ đồ bàn',
    icon: <Grid3x3 size={20} />,
    href: '/tables'
  },
  {
    label: 'Báo cáo',
    icon: <BarChart3 size={20} />,
    href: '/reports'
  }
]

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false)

  const handleLogout = () => {
    setIsLogoutModalOpen(true)
  }

  const handleConfirmLogout = () => {
    // Xóa token và các thông tin đăng nhập
    localStorage.removeItem('admin_token')
    
    // Chuyển về trang đăng nhập
    router.push('/login')
  }

  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col h-screen">
      {/* Logo - Phần trên cùng */}
      <div className="h-16 flex items-center gap-2 px-6 border-b border-gray-200">
        <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
          <Coffee size={20} className="text-white" />
        </div>
        <span className="text-xl font-bold text-gray-800">Admin</span>
      </div>

      {/* Menu Items */}
      <nav className="flex-1 py-6 px-3">
        <ul className="space-y-1">
          {menuItems.map((item) => {
            const isActive = pathname === item.href
            
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors',
                    !isActive && 'hover:bg-gray-50 text-gray-700'
                  )}
                  style={isActive ? {
                    backgroundColor: '#fff7ed',
                    color: '#f97316',
                    fontWeight: '500'
                  } : {}}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* User Profile */}
      <div className="border-t border-gray-200 p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 bg-primary-500 rounded-full flex items-center justify-center">
            <User size={20} className="text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-800">Nguyễn Văn A</p>
            <p className="text-xs text-gray-500">Quản trị viên</p>
          </div>
        </div>
        
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
        >
          <LogOut size={16} />
          <span>Đăng xuất</span>
        </button>
      </div>

      {/* Logout Confirmation Modal */}
      <ConfirmLogoutModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
      />
    </aside>
  )
}
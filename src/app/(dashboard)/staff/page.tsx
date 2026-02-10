'use client'

import { useMemo, useState } from 'react'
import Header from '@/components/layout/Header'
import RoleBadge from '@/components/ui/RoleBadge'
import StatusBadge from '@/components/ui/StatusBadge'
import Modal from '@/components/ui/Modal'
import { Staff, StaffRole } from '@/types'
import { Search, Plus, Edit, Eye, Trash2, Clock, ChevronDown } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { vi } from 'date-fns/locale'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { employeesService, usersService } from '@/lib/api'

type UnknownEmployee = Record<string, any>

function normalizeRole(input: unknown): StaffRole {
  const v = String(input ?? '').toLowerCase()
  if (v.includes('kitchen') || v.includes('bep') || v.includes('bar')) return 'kitchen'
  if (v.includes('manager') || v.includes('admin') || v.includes('quan')) return 'manager'
  return 'server'
}

function normalizeStatus(input: unknown): 'active' | 'inactive' {
  const v = String(input ?? '').toLowerCase()
  if (v === 'inactive' || v === 'disabled' || v === '0' || v === 'false') return 'inactive'
  return 'active'
}

function toStaff(e: UnknownEmployee): Staff {
  const id = e.id ?? e._id ?? e.employeeId ?? e.employee_id ?? String(Math.random())
  const name =
    e.name ??
    e.fullName ??
    e.full_name ??
    e.employeeName ??
    e.employee_name ??
    'Không rõ'
  const account =
    e.account ??
    e.username ??
    e.userName ??
    e.email ??
    e.phone ??
    e.code ??
    String(id)

  const lastActivity =
    e.lastActivity ??
    e.last_activity ??
    e.lastActiveAt ??
    e.last_active_at ??
    e.updatedAt ??
    e.updated_at ??
    e.createdAt ??
    e.created_at ??
    new Date().toISOString()

  return {
    id: String(id),
    name: String(name),
    account: String(account),
    role: normalizeRole(e.role ?? e.position ?? e.title),
    status: normalizeStatus(e.status ?? e.isActive ?? e.active),
    lastActivity: String(lastActivity),
    avatar: e.avatar ?? e.avatarUrl ?? e.image ?? undefined,
  }
}

function getInitials(name: string): string {
  const parts = name.split(' ')
  if (parts.length >= 2) {
    return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase()
  }
  return name.substring(0, 2).toUpperCase()
}

function formatLastActivity(dateString: string): string {
  try {
    const date = new Date(dateString)
    return formatDistanceToNow(date, { addSuffix: true, locale: vi })
  } catch {
    return 'Không xác định'
  }
}

interface AddStaffFormData {
  name: string
  account: string
  password: string
  role: StaffRole
}

export default function StaffPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState<AddStaffFormData>({
    name: '',
    account: '',
    password: '',
    role: 'server',
  })
  const [errors, setErrors] = useState<Partial<Record<keyof AddStaffFormData, string>>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const queryClient = useQueryClient()

  // Danh sách nhân viên lấy từ API local: http://localhost:3006/users
  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await usersService.getAll()
      // Accept both array and wrapped responses
      const raw = Array.isArray(res.data) ? res.data : res.data?.data ?? res.data?.users ?? []
      return (raw as UnknownEmployee[]).map(toStaff)
    },
  })

  const staff = usersQuery.data ?? []

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return staff
    return staff.filter(
      (member) =>
        member.name.toLowerCase().includes(q) ||
        member.account.toLowerCase().includes(q)
    )
  }, [searchQuery, staff])

  const roleOptions: { value: StaffRole; label: string }[] = [
    { value: 'server', label: 'Phục vụ' },
    { value: 'kitchen', label: 'Bếp/Bar' },
    { value: 'manager', label: 'Quản lý' },
  ]

  const handleAddStaff = () => {
    setEditingId(null)
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingId(null)
    setFormData({ name: '', account: '', password: '', role: 'server' })
    setErrors({})
    setIsRoleDropdownOpen(false)
    setSubmitError(null)
  }

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof AddStaffFormData, string>> = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Vui lòng nhập họ và tên'
    }

    if (!formData.account.trim()) {
      newErrors.account = 'Vui lòng nhập tài khoản'
    } else if (
      staff.some(
        (s) =>
          s.account === formData.account.trim() &&
          // Cho phép trùng với chính mình khi sửa
          (editingId === null || s.id !== editingId)
      )
    ) {
      newErrors.account = 'Tài khoản đã tồn tại'
    }

    // Khi thêm mới thì bắt buộc mật khẩu; khi sửa có thể bỏ qua
    if (!editingId) {
      if (!formData.password.trim()) {
        newErrors.password = 'Vui lòng nhập mật khẩu'
      } else if (formData.password.length < 6) {
        newErrors.password = 'Mật khẩu phải có ít nhất 6 ký tự'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message })
    setTimeout(() => {
      setToast(null)
    }, 3000)
  }

  const createUserMutation = useMutation({
    mutationFn: async () => {
      setSubmitError(null)
      // Tùy backend /users, bạn điều chỉnh payload cho khớp
      return usersService.create({
        name: formData.name.trim(),
        account: formData.account.trim(),
        password: formData.password,
        role: formData.role,
      })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['users'] })
      handleCloseModal()
      showToast('success', 'Thêm nhân viên thành công')
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ??
        err?.message ??
        'Không thể thêm nhân viên. Vui lòng thử lại.'
      setSubmitError(String(msg))
      showToast('error', 'Thêm nhân viên thất bại')
    },
  })

  const updateUserMutation = useMutation({
    mutationFn: async (id: string) => {
      setSubmitError(null)
      const payload: any = {
        name: formData.name.trim(),
        account: formData.account.trim(),
        role: formData.role,
      }
      if (formData.password.trim()) {
        payload.password = formData.password
      }
      return usersService.update(id, payload)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['users'] })
      handleCloseModal()
      showToast('success', 'Cập nhật nhân viên thành công')
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ??
        err?.message ??
        'Không thể cập nhật nhân viên. Vui lòng thử lại.'
      setSubmitError(String(msg))
      showToast('error', 'Cập nhật nhân viên thất bại')
    },
  })

  // ✅ ĐÚNG: Khai báo useMutation ở top level của component
  const deleteUserMutation = useMutation({
    mutationFn: async (id: string) => usersService.delete(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['users'] })
      showToast('success', 'Xóa nhân viên thành công')
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ??
        err?.message ??
        'Không thể xóa nhân viên. Vui lòng thử lại.'
      console.error(msg)
      showToast('error', 'Xóa nhân viên thất bại')
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    if (editingId) {
      updateUserMutation.mutate(editingId)
    } else {
      createUserMutation.mutate()
    }
  }

  const handleInputChange = (field: keyof AddStaffFormData, value: string | StaffRole) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    // Clear error khi user bắt đầu nhập
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  const handleEdit = (id: string) => {
    const current = staff.find((s) => s.id === id)
    if (!current) return

    setEditingId(id)
    setFormData({
      name: current.name,
      account: current.account,
      password: '',
      role: current.role,
    })
    setErrors({})
    setSubmitError(null)
    setIsRoleDropdownOpen(false)
    setIsModalOpen(true)
  }

  const handleView = (id: string) => {
    // TODO: Implement view staff details
    console.log('View staff:', id)
  }

  // ✅ ĐÚNG: Gọi mutate với id
  const handleDelete = (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa nhân viên này?')) return
    deleteUserMutation.mutate(id)
  }

  return (
    <div>
      <Header title="Nhân viên" />
      
      <div className="p-8">
        {/* Quản lý nhân viên Section */}
        <div className="mb-6">
          {/* Title and Add Button Row */}
          <div className="flex items-center justify-between mb-4" style={{ minHeight: '60px' }}>
            <div>
              <h2 className="text-lg font-semibold text-gray-800 mb-2">
                Quản lý nhân viên
              </h2>
              <p className="text-sm text-gray-600">
                Tổng số: {filteredStaff.length} nhân viên
              </p>
            </div>
            
            {/* Add Staff Button */}
            <button
              type="button"
              onClick={handleAddStaff}
              style={{ 
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 16px',
                backgroundColor: '#f97316',
                color: 'white',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '500',
                whiteSpace: 'nowrap',
                boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#ea580c'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#f97316'
              }}
            >
              <Plus size={20} />
              <span>Thêm nhân viên</span>
            </button>
          </div>
          
          {/* Search Bar */}
          <div className="mb-6">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Tìm kiếm nhân viên..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Staff Table */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    TÊN
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    TÀI KHOẢN
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    VAI TRÒ
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    TRẠNG THÁI
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    HOẠT ĐỘNG GẦN NHẤT
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    THAO TÁC
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {usersQuery.isLoading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-gray-500">
                      Đang tải dữ liệu...
                    </td>
                  </tr>
                ) : usersQuery.isError ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-red-600">
                      Không thể tải danh sách nhân viên. Vui lòng kiểm tra API `http://localhost:3006/users`.
                    </td>
                  </tr>
                ) : filteredStaff.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                      Không tìm thấy nhân viên nào
                    </td>
                  </tr>
                ) : (
                  filteredStaff.map((member) => (
                    <tr key={member.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-primary-500 rounded-full flex items-center justify-center text-white font-medium text-sm">
                            {getInitials(member.name)}
                          </div>
                          <span className="text-sm font-medium text-gray-900">
                            {member.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-600">{member.account}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <RoleBadge role={member.role} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <StatusBadge status={member.status} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Clock size={16} className="text-gray-400" />
                          <span>{formatLastActivity(member.lastActivity)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleEdit(member.id)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Chỉnh sửa"
                          >
                            <Edit size={18} />
                          </button>
                          <button
                            onClick={() => handleView(member.id)}
                            className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
                            title="Xem chi tiết"
                          >
                            <Eye size={18} />
                          </button>
                          <button
                            onClick={() => handleDelete(member.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Xóa"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Staff Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingId ? 'Cập nhật nhân viên' : 'Thêm nhân viên mới'}
        size="md"
      >
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 gap-6 mb-6">
            {/* Left Column */}
            <div className="space-y-4">
              {/* Họ và tên */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Họ và tên <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="Nhập họ và tên"
                  className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                    errors.name ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-500">{errors.name}</p>
                )}
              </div>

              {/* Mật khẩu */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Mật khẩu <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                    errors.password ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.password && (
                  <p className="mt-1 text-sm text-red-500">{errors.password}</p>
                )}
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-4">
              {/* Tài khoản */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tài khoản <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.account}
                  onChange={(e) => handleInputChange('account', e.target.value)}
                  placeholder="Nhập tài khoản"
                  className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                    errors.account ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.account && (
                  <p className="mt-1 text-sm text-red-500">{errors.account}</p>
                )}
              </div>

              {/* Vai trò */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Vai trò <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white text-left flex items-center justify-between"
                  >
                    <span>
                      {roleOptions.find((opt) => opt.value === formData.role)?.label}
                    </span>
                    <ChevronDown
                      size={20}
                      className={`text-gray-400 transition-transform ${
                        isRoleDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isRoleDropdownOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setIsRoleDropdownOpen(false)}
                      />
                      <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg">
                        {roleOptions.map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => {
                              handleInputChange('role', option.value)
                              setIsRoleDropdownOpen(false)
                            }}
                            className={`w-full px-4 py-2.5 text-left hover:bg-gray-50 transition-colors first:rounded-t-lg last:rounded-b-lg ${
                              formData.role === option.value
                                ? 'bg-primary-50 text-primary-600'
                                : 'text-gray-700'
                            }`}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {submitError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {submitError}
            </div>
          )}

          {/* Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={handleCloseModal}
              className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors font-medium"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={createUserMutation.isPending || updateUserMutation.isPending}
              style={{
                padding: '10px 24px',
                backgroundColor:
                  createUserMutation.isPending || updateUserMutation.isPending ? '#fb923c' : '#f97316',
                color: 'white',
                borderRadius: '8px',
                border: 'none',
                cursor:
                  createUserMutation.isPending || updateUserMutation.isPending ? 'not-allowed' : 'pointer',
                fontSize: '14px',
                fontWeight: '500'
              }}
              onMouseEnter={(e) => {
                if (!createUserMutation.isPending && !updateUserMutation.isPending) {
                  e.currentTarget.style.backgroundColor = '#ea580c'
                }
              }}
              onMouseLeave={(e) => {
                if (!createUserMutation.isPending && !updateUserMutation.isPending) {
                  e.currentTarget.style.backgroundColor = '#f97316'
                }
              }}
            >
              {createUserMutation.isPending || updateUserMutation.isPending
                ? 'Đang lưu...'
                : editingId
                ? 'Cập nhật'
                : 'Thêm nhân viên'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Toast notifications */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50">
          <div
            className={`rounded-lg px-4 py-3 shadow-lg text-sm ${
              toast.type === 'success'
                ? 'bg-green-50 text-green-700 border border-green-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}
    </div>
  )
}
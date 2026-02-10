'use client'

import { useMemo, useState } from 'react'
import Header from '@/components/layout/Header'
import MenuStatusBadge from '@/components/ui/MenuStatusBadge'
import CategoryBadge from '@/components/ui/CategoryBadge'
import Modal from '@/components/ui/Modal'
import DeleteConfirmModal from '@/components/ui/DeleteConfirmModal'
import { MenuItem, MenuCategory, MenuStatus } from '@/types'
import { Search, Plus, Edit, Trash2, Filter, ChevronDown } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { productsService, categoriesService } from '@/lib/api'

type UnknownProduct = Record<string, any>

interface Category {
  id: number
  name: string
}

function normalizeCategory(input: unknown): MenuCategory {
  const v = String(input ?? '').toLowerCase()
  if (v.includes('appet') || v.includes('khai')) return 'appetizer'
  if (v.includes('drink') || v.includes('do uong') || v.includes('đồ uống') || v.includes('nuoc')) return 'drink'
  if (v.includes('dessert') || v.includes('trang')) return 'dessert'
  return 'main'
}

function normalizeStatus(input: unknown): MenuStatus {
  const v = String(input ?? '').toLowerCase()
  if (v.includes('out') || v.includes('het') || v.includes('sold') || v === '0' || v === 'false') return 'out_of_stock'
  if (v.includes('hidden') || v.includes('an') || v.includes('disable')) return 'hidden'
  return 'available'
}

function toMenuItem(p: UnknownProduct): MenuItem {
  const id = p.id ?? p._id ?? p.productId ?? p.product_id ?? String(Math.random())
  const name = p.name ?? p.productName ?? p.product_name ?? p.title ?? 'Không rõ'
  const priceRaw = p.price ?? p.unitPrice ?? p.unit_price ?? p.cost ?? 0
  const price = typeof priceRaw === 'number' ? priceRaw : parseInt(String(priceRaw).replace(/[^\d]/g, '')) || 0

  return {
    id: String(id),
    name: String(name),
    category: normalizeCategory(p.category ?? p.type ?? p.group ?? p.groupName),
    price,
    status: normalizeStatus(p.status ?? p.isAvailable ?? p.available ?? p.isVisible ?? p.visible),
    description: p.description ?? p.desc ?? undefined,
    image: p.image ?? p.imageUrl ?? p.thumbnail ?? undefined,
  }
}

interface AddMenuItemFormData {
  name: string
  categoryId: number | null
  price: string
  description: string
  isEnable: boolean
  image: File | null
}

const categoryOptions: { value: MenuCategory; label: string }[] = [
  { value: 'main', label: 'Món chính' },
  { value: 'appetizer', label: 'Khai vị' },
  { value: 'drink', label: 'Đồ uống' },
  { value: 'dessert', label: 'Tráng miệng' },
]

const statusOptions: { value: MenuStatus; label: string }[] = [
  { value: 'available', label: 'Còn món' },
  { value: 'out_of_stock', label: 'Hết món' },
  { value: 'hidden', label: 'Tạm ẩn' },
]

export default function MenuPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory | 'all'>('all')
  const [selectedStatus, setSelectedStatus] = useState<MenuStatus | 'all'>('all')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isEditingMode, setIsEditingMode] = useState(false)
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false)
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false)
  const [formData, setFormData] = useState<AddMenuItemFormData>({
    name: '',
    categoryId: null,
    price: '',
    description: '',
    isEnable: true,
    image: null,
  })
  const [errors, setErrors] = useState<Partial<Record<keyof AddMenuItemFormData, string>>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  
  // Delete states
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<MenuItem | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleteSuccess, setDeleteSuccess] = useState<string | null>(null)
  const [editSuccess, setEditSuccess] = useState<string | null>(null)

  const queryClient = useQueryClient()

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await categoriesService.getAll()
      return (res.data || []) as Category[]
    },
  })

  const productsQuery = useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const res = await productsService.getAll()
      const raw = Array.isArray(res.data) ? res.data : res.data?.data ?? res.data?.products ?? []
      return (raw as UnknownProduct[]).map(toMenuItem)
    },
  })

  const menuItems = productsQuery.data ?? []

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return menuItems.filter((item) => {
      const matchesSearch = !q || item.name.toLowerCase().includes(q)
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory
      const matchesStatus = selectedStatus === 'all' || item.status === selectedStatus
      return matchesSearch && matchesCategory && matchesStatus
    })
  }, [menuItems, searchQuery, selectedCategory, selectedStatus])

  const handleAddItem = () => {
    setIsEditingMode(false)
    setEditingItemId(null)
    setFormData({ 
      name: '', 
      categoryId: null, 
      price: '', 
      description: '',
      isEnable: true,
      image: null,
    })
    setErrors({})
    setSubmitError(null)
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setIsEditingMode(false)
    setEditingItemId(null)
    setFormData({ 
      name: '', 
      categoryId: null, 
      price: '', 
      description: '',
      isEnable: true,
      image: null,
    })
    setErrors({})
    setIsCategoryDropdownOpen(false)
    setSubmitError(null)
  }

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof AddMenuItemFormData, string>> = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Vui lòng nhập tên món'
    }

    if (!formData.categoryId) {
      newErrors.categoryId = 'Vui lòng chọn danh mục'
    }

    if (!formData.price.trim()) {
      newErrors.price = 'Vui lòng nhập giá'
    } else {
      const priceNum = parseInt(formData.price.replace(/[^\d]/g, ''))
      if (isNaN(priceNum) || priceNum <= 0) {
        newErrors.price = 'Giá không hợp lệ'
      }
    }

    if (!formData.image) {
      // Chỉ bắt buộc ảnh khi thêm mới, không bắt buộc khi chỉnh sửa
      if (!isEditingMode) {
        newErrors.image = 'Vui lòng chọn ảnh món ăn'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const createProductMutation = useMutation({
    mutationFn: async () => {
      setSubmitError(null)

      // Tạo FormData để gửi dữ liệu tới backend
      const formDataPayload = new FormData()
      formDataPayload.append('name', formData.name.trim())
      formDataPayload.append('price', String(parseInt(formData.price.replace(/[^\d]/g, '')) || 0))
      formDataPayload.append('categoryId', String(formData.categoryId))
      formDataPayload.append('description', formData.description.trim())
      formDataPayload.append('isEnable', String(formData.isEnable))
      
      // Thêm file ảnh
      if (formData.image) {
        formDataPayload.append('image', formData.image)
      }

      return productsService.create(formDataPayload)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['products'] })
      handleCloseModal()
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ??
        err?.message ??
        'Không thể thêm món. Vui lòng thử lại.'
      setSubmitError(String(msg))
    },
  })

  // Edit mutation - xử lý cập nhật món
  const editProductMutation = useMutation({
    mutationFn: async () => {
      setSubmitError(null)
      if (!editingItemId) throw new Error('Không tìm thấy ID sản phẩm')

      // Tạo FormData để gửi dữ liệu tới backend
      const formDataPayload = new FormData()
      formDataPayload.append('name', formData.name.trim())
      formDataPayload.append('price', String(parseInt(formData.price.replace(/[^\d]/g, '')) || 0))
      formDataPayload.append('categoryId', String(formData.categoryId))
      formDataPayload.append('description', formData.description.trim())
      formDataPayload.append('isEnable', String(formData.isEnable))
      
      // Chỉ thêm file ảnh nếu có file mới (File object - không phải string)
      if (formData.image && formData.image instanceof File) {
        formDataPayload.append('image', formData.image)
      }

      return productsService.update(editingItemId, formDataPayload)
    },
    onSuccess: async () => {
      setEditSuccess('Cập nhật món thành công!')
      await queryClient.invalidateQueries({ queryKey: ['products'] })
      handleCloseModal()
      
      // Ẩn thông báo sau 3 giây
      setTimeout(() => setEditSuccess(null), 3000)
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ??
        err?.message ??
        'Không thể cập nhật món. Vui lòng thử lại.'
      setSubmitError(String(msg))
    },
  })

  // Delete mutation - xử lý xóa món
  const deleteProductMutation = useMutation({
    mutationFn: async (id: string) => {
      setDeleteError(null)
      return productsService.delete(id)
    },
    onSuccess: async () => {
      setDeleteSuccess('Xóa món thành công!')
      setDeleteModalOpen(false)
      setItemToDelete(null)
      
      // Refresh danh sách
      await queryClient.invalidateQueries({ queryKey: ['products'] })
      
      // Ẩn thông báo sau 3 giây
      setTimeout(() => setDeleteSuccess(null), 3000)
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ??
        err?.message ??
        'Không thể xóa món. Vui lòng thử lại.'
      setDeleteError(String(msg))
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    if (isEditingMode) {
      editProductMutation.mutate()
    } else {
      createProductMutation.mutate()
    }
  }

  const handleInputChange = (field: keyof AddMenuItemFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  const handleUploadImage = () => {
    // TODO: Implement image upload
    console.log('Upload image clicked')
  }

  const handleEdit = (id: string) => {
    const item = menuItems.find((m) => m.id === id)
    if (!item) return

    // Gọi API để lấy full details của product (bao gồm categoryId)
    productsService.getById(id).then((res) => {
      const product = res.data
      
      setIsEditingMode(true)
      setEditingItemId(id)
      setFormData({
        name: product.name || item.name,
        categoryId: product.categoryId || null,
        price: String(product.price || item.price),
        description: product.description || item.description || '',
        isEnable: product.isEnable !== undefined ? product.isEnable : (item.status === 'available' || item.status === 'out_of_stock'),
        image: null,
      })
      setErrors({})
      setSubmitError(null)
      setIsModalOpen(true)
    }).catch((err) => {
      console.error('Lỗi khi tải chi tiết sản phẩm:', err)
      // Fallback nếu API fail
      setIsEditingMode(true)
      setEditingItemId(id)
      setFormData({
        name: item.name,
        categoryId: null,
        price: String(item.price),
        description: item.description || '',
        isEnable: item.status === 'available' || item.status === 'out_of_stock',
        image: null,
      })
      setErrors({})
      setSubmitError(null)
      setIsModalOpen(true)
    })
  }

  const handleDelete = (id: string) => {
    const item = menuItems.find((m) => m.id === id)
    if (!item) return

    setItemToDelete(item)
    setDeleteError(null)
    setDeleteModalOpen(true)
  }

  const handleConfirmDelete = () => {
    if (!itemToDelete) return
    deleteProductMutation.mutate(itemToDelete.id)
  }

  const handleCloseDeleteModal = () => {
    if (deleteProductMutation.isPending) return
    
    setDeleteModalOpen(false)
    setItemToDelete(null)
    setDeleteError(null)
  }

  return (
    <div>
      <Header title="Thực đơn" />
      
      <div className="p-8">
        {/* Toast notifications */}
        {deleteSuccess && (
          <div className="fixed top-4 right-4 z-50 bg-green-50 border border-green-200 rounded-lg px-4 py-3 text-sm text-green-700 shadow-lg animate-in fade-in slide-in-from-top">
            ✓ {deleteSuccess}
          </div>
        )}

        {editSuccess && (
          <div className="fixed top-4 right-4 z-50 bg-green-50 border border-green-200 rounded-lg px-4 py-3 text-sm text-green-700 shadow-lg animate-in fade-in slide-in-from-top">
            ✓ {editSuccess}
          </div>
        )}
        
        {deleteError && (
          <div className="fixed top-4 right-4 z-50 bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700 shadow-lg animate-in fade-in slide-in-from-top">
            ✕ {deleteError}
          </div>
        )}
        {/* Quản lý thực đơn Section */}
        <div className="mb-6">
          {/* Title and Add Button Row */}
          <div className="flex items-center justify-between mb-4" style={{ minHeight: '60px' }}>
            <div>
              <h2 className="text-lg font-semibold text-gray-800 mb-2">
                Quản lý thực đơn
              </h2>
              <p className="text-sm text-gray-600">
                Quản lý thực đơn và giá món ({filteredItems.length} món)
              </p>
            </div>
            
            {/* Add Menu Item Button */}
            <button
              type="button"
              onClick={handleAddItem}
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
              <span>Thêm món</span>
            </button>
          </div>
          
          {/* Search and Filters */}
          <div className="flex items-center gap-4 mb-6">
            {/* Search Bar */}
            <div className="flex-1 relative max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Tìm kiếm món..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            {/* Category Filter */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setIsCategoryDropdownOpen(!isCategoryDropdownOpen)
                  setIsStatusDropdownOpen(false)
                }}
                className="flex items-center gap-2 px-4 py-2.5 border border-gray-300 rounded-lg bg-white text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <Filter size={18} className="text-gray-400" />
                <span>
                  {selectedCategory === 'all' 
                    ? 'Tất cả danh mục' 
                    : categoryOptions.find((opt) => opt.value === selectedCategory)?.label}
                </span>
                <ChevronDown
                  size={18}
                  className={`text-gray-400 transition-transform ${
                    isCategoryDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isCategoryDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setIsCategoryDropdownOpen(false)}
                  />
                  <div className="absolute z-20 w-48 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('all')
                        setIsCategoryDropdownOpen(false)
                      }}
                      className={`w-full px-4 py-2.5 text-left hover:bg-gray-50 transition-colors first:rounded-t-lg ${
                        selectedCategory === 'all' ? 'bg-primary-50 text-primary-600' : 'text-gray-700'
                      }`}
                    >
                      Tất cả danh mục
                    </button>
                    {categoryOptions.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(option.value)
                          setIsCategoryDropdownOpen(false)
                        }}
                        className={`w-full px-4 py-2.5 text-left hover:bg-gray-50 transition-colors last:rounded-b-lg ${
                          selectedCategory === option.value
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

            {/* Status Filter */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setIsStatusDropdownOpen(!isStatusDropdownOpen)
                  setIsCategoryDropdownOpen(false)
                }}
                className="flex items-center gap-2 px-4 py-2.5 border border-gray-300 rounded-lg bg-white text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <span>
                  {selectedStatus === 'all' 
                    ? 'Tất cả trạng thái' 
                    : statusOptions.find((opt) => opt.value === selectedStatus)?.label}
                </span>
                <ChevronDown
                  size={18}
                  className={`text-gray-400 transition-transform ${
                    isStatusDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isStatusDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setIsStatusDropdownOpen(false)}
                  />
                  <div className="absolute z-20 w-48 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStatus('all')
                        setIsStatusDropdownOpen(false)
                      }}
                      className={`w-full px-4 py-2.5 text-left hover:bg-gray-50 transition-colors first:rounded-t-lg ${
                        selectedStatus === 'all' ? 'bg-primary-50 text-primary-600' : 'text-gray-700'
                      }`}
                    >
                      Tất cả trạng thái
                    </button>
                    {statusOptions.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setSelectedStatus(option.value)
                          setIsStatusDropdownOpen(false)
                        }}
                        className={`w-full px-4 py-2.5 text-left hover:bg-gray-50 transition-colors last:rounded-b-lg ${
                          selectedStatus === option.value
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

        {/* Menu Items Table */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    TÊN MÓN
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    DANH MỤC
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    GIÁ
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    TRẠNG THÁI
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    THAO TÁC
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {productsQuery.isLoading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-gray-500">
                      Đang tải dữ liệu...
                    </td>
                  </tr>
                ) : productsQuery.isError ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-red-600">
                      Không thể tải danh sách món. Vui lòng kiểm tra API `http://172.31.114.119:3000/products`.
                    </td>
                  </tr>
                ) : filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                      Không tìm thấy món nào
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-medium text-gray-900">
                          {item.name}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <CategoryBadge category={item.category} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-900 font-medium">
                          {formatCurrency(item.price)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <MenuStatusBadge status={item.status} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleEdit(item.id)}
                            disabled={deleteProductMutation.isPending || editProductMutation.isPending || createProductMutation.isPending}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Chỉnh sửa"
                          >
                            <Edit size={18} />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            disabled={deleteProductMutation.isPending || editProductMutation.isPending || createProductMutation.isPending}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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

      {/* Add/Edit Menu Item Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={isEditingMode ? 'Chỉnh sửa món' : 'Thêm món mới'}
        size="md"
      >
        <form onSubmit={handleSubmit} className="flex flex-col">
          <div className="space-y-3 flex-1">
            {/* Tên món */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tên món <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Ví dụ: Phở bò đặc biệt"
                className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                  errors.name ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-500">{errors.name}</p>
              )}
            </div>

            {/* Danh mục */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Danh mục <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setIsCategoryDropdownOpen(!isCategoryDropdownOpen)
                  }}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white text-left flex items-center justify-between"
                >
                  <span>
                    {formData.categoryId ? 
                      categoriesQuery.data?.find(cat => cat.id === formData.categoryId)?.name 
                      : 'Chọn danh mục'}
                  </span>
                  <ChevronDown
                    size={20}
                    className={`text-gray-400 transition-transform ${
                      isCategoryDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {errors.categoryId && (
                  <p className="mt-1 text-sm text-red-500">{errors.categoryId}</p>
                )}

                {isCategoryDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setIsCategoryDropdownOpen(false)}
                    />
                    <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg">
                      {categoriesQuery.isLoading ? (
                        <div className="px-4 py-3 text-sm text-gray-500">Đang tải danh mục...</div>
                      ) : categoriesQuery.data?.length === 0 ? (
                        <div className="px-4 py-3 text-sm text-gray-500">Không có danh mục</div>
                      ) : (
                        categoriesQuery.data?.map((category) => (
                          <button
                            key={category.id}
                            type="button"
                            onClick={() => {
                              handleInputChange('categoryId', category.id)
                              setIsCategoryDropdownOpen(false)
                            }}
                            className={`w-full px-4 py-2.5 text-left hover:bg-gray-50 transition-colors first:rounded-t-lg last:rounded-b-lg ${
                              formData.categoryId === category.id
                                ? 'bg-primary-50 text-primary-600'
                                : 'text-gray-700'
                            }`}
                          >
                            {category.name}
                          </button>
                        ))
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Giá (VNĐ) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Giá (VNĐ) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.price}
                onChange={(e) => {
                  const value = e.target.value.replace(/[^\d]/g, '')
                  handleInputChange('price', value)
                }}
                className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                  errors.price ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.price && (
                <p className="mt-1 text-sm text-red-500">{errors.price}</p>
              )}
            </div>

            {/* Mô tả */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mô tả
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Mô tả chi tiết về món ăn..."
                rows={4}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
              />
            </div>

            {/* Thành phần */}
            {/* Hình ảnh */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Hình ảnh {!isEditingMode && <span className="text-red-500">*</span>} {isEditingMode && <span className="text-gray-400">(tùy chọn)</span>}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null
                    handleInputChange('image', file)
                  }}
                  className={`flex-1 px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                    errors.image ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
              </div>
              {formData.image && (
                <p className="mt-1 text-sm text-green-600">
                  ✓ Đã chọn: {formData.image.name}
                </p>
              )}
              {errors.image && (
                <p className="mt-1 text-sm text-red-500">{errors.image}</p>
              )}
            </div>

            {/* Checkbox */}
            <div className="flex items-center">
              <input
                type="checkbox"
                id="isEnable"
                checked={formData.isEnable}
                onChange={(e) => handleInputChange('isEnable', e.target.checked)}
                className="w-4 h-4 text-primary-500 border-gray-300 rounded focus:ring-primary-500"
              />
              <label htmlFor="isEnable" className="ml-2 text-sm text-gray-700">
                Hiển thị món trong thực đơn
              </label>
            </div>
          </div>

          {submitError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {submitError}
            </div>
          )}

          {/* Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 mt-6 border-t border-gray-200 flex-shrink-0">
            <button
              type="button"
              onClick={handleCloseModal}
              disabled={createProductMutation.isPending || editProductMutation.isPending}
              className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={createProductMutation.isPending || editProductMutation.isPending}
              style={{
                padding: '10px 24px',
                backgroundColor: (createProductMutation.isPending || editProductMutation.isPending) ? '#fb923c' : '#f97316',
                color: 'white',
                borderRadius: '8px',
                border: 'none',
                cursor: (createProductMutation.isPending || editProductMutation.isPending) ? 'not-allowed' : 'pointer',
                fontSize: '14px',
                fontWeight: '500',
                opacity: (createProductMutation.isPending || editProductMutation.isPending) ? 0.7 : 1
              }}
              onMouseEnter={(e) => {
                if (!createProductMutation.isPending && !editProductMutation.isPending) e.currentTarget.style.backgroundColor = '#ea580c'
              }}
              onMouseLeave={(e) => {
                if (!createProductMutation.isPending && !editProductMutation.isPending) e.currentTarget.style.backgroundColor = '#f97316'
              }}
            >
              {createProductMutation.isPending ? 'Đang thêm...' : editProductMutation.isPending ? 'Đang cập nhật...' : isEditingMode ? 'Cập nhật' : 'Thêm món'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        isOpen={deleteModalOpen}
        onClose={handleCloseDeleteModal}
        onConfirm={handleConfirmDelete}
        title="Xóa món ăn"
        itemName={itemToDelete?.name}
        isLoading={deleteProductMutation.isPending}
        error={deleteError}
      />
    </div>
  )
}

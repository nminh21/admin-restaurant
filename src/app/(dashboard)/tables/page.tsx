'use client'

import { useMemo, useState } from 'react'
import Header from '@/components/layout/Header'
import TableCard from '@/components/tables/TableCard'
import Modal from '@/components/ui/Modal'
import { Table, TableArea } from '@/types'
import { Plus, ChevronDown } from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { tablesService } from '@/lib/api'

type UnknownTable = Record<string, any>

function toTable(t: UnknownTable): Table {
  // API Response format:
  // {
  //   id: number,
  //   number: string (tên bàn),
  //   capacity: number,
  //   floorId: number,
  //   status: boolean (true = available, false = occupied),
  //   createdAt: string,
  //   updatedAt: string
  // }
  const id = t.id ?? t._id ?? t.tableId ?? t.table_id ?? String(Math.random())
  const name = t.number ?? t.name ?? t.tableName ?? t.table_name ?? t.code ?? 'Bàn'

  // Map floorId sang area key (floor1, floor2, floor3, etc.)
  const floorId = t.floorId ?? t.floor ?? t.floorNumber ?? t.level ?? 1
  const areaKey = `floor${floorId || 1}`

  const capacityRaw = t.capacity ?? t.seats ?? t.seat ?? t.numberOfSeats ?? t.number_of_seats ?? 0
  const capacity =
    typeof capacityRaw === 'number'
      ? capacityRaw
      : parseInt(String(capacityRaw).replace(/[^\d]/g, '')) || 0

  // Map status boolean: true -> available, false -> occupied
  let mappedStatus: 'available' | 'occupied' | 'reserved' | undefined
  if (typeof t.status === 'boolean') {
    mappedStatus = t.status ? 'available' : 'occupied'
  } else if (typeof t.status === 'string') {
    const s = t.status.toLowerCase()
    if (s === 'available' || s === 'occupied' || s === 'reserved') {
      mappedStatus = s as 'available' | 'occupied' | 'reserved'
    } else {
      mappedStatus = undefined
    }
  } else {
    mappedStatus = undefined
  }

  return {
    id: String(id),
    name: String(name),
    area: areaKey,
    capacity,
    status: mappedStatus,
  }
}

function groupTablesByArea(tables: Table[]): TableArea[] {
  const map = new Map<string, TableArea>()
  for (const table of tables) {
    const key = table.area || 'Khác'
    if (!map.has(key)) {
      // If area is like "floor1" / "vip", make a nicer label
      const label =
        key === 'vip'
          ? 'VIP'
          : key.startsWith('floor')
            ? `Tầng ${key.replace('floor', '') || '1'}`
            : key
      map.set(key, { id: key, name: label, tables: [] })
    }
    map.get(key)!.tables.push(table)
  }

  // Stable order: floor1, floor2, vip, others
  const order = ['floor1', 'floor2', 'vip']
  const areas = Array.from(map.values())
  areas.sort((a, b) => {
    const ai = order.indexOf(a.id)
    const bi = order.indexOf(b.id)
    if (ai !== -1 || bi !== -1) return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi)
    return a.name.localeCompare(b.name)
  })
  return areas
}

interface AddTableFormData {
  name: string
  floorId: string
  capacity: string
}

const floorOptions = [
  { value: '1', label: 'Tầng 1' },
  { value: '2', label: 'Tầng 2' },
  { value: '3', label: 'Tầng VIP' },
]

export default function TablesPage() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isEditingMode, setIsEditingMode] = useState(false)
  const [editingTableId, setEditingTableId] = useState<string | null>(null)
  const [isFloorDropdownOpen, setIsFloorDropdownOpen] = useState(false)
  const [formData, setFormData] = useState<AddTableFormData>({
    name: '',
    floorId: '1',
    capacity: '',
  })
  const [errors, setErrors] = useState<Partial<Record<keyof AddTableFormData, string>>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [editSuccess, setEditSuccess] = useState<string | null>(null)
  const [deleteSuccess, setDeleteSuccess] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const queryClient = useQueryClient()

  const tablesQuery = useQuery({
    queryKey: ['tables'],
    queryFn: async () => {
      const res = await tablesService.getAll()
      const raw = Array.isArray(res.data) ? res.data : res.data?.data ?? res.data?.tables ?? []
      return (raw as UnknownTable[]).map(toTable)
    },
  })

  const tableAreas = useMemo(() => groupTablesByArea(tablesQuery.data ?? []), [tablesQuery.data])

  const totalTables = tableAreas.reduce((sum, area) => sum + area.tables.length, 0)

  const handleAddTable = () => {
    setIsEditingMode(false)
    setEditingTableId(null)
    setFormData({ name: '', floorId: '1', capacity: '' })
    setErrors({})
    setSubmitError(null)
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setIsEditingMode(false)
    setEditingTableId(null)
    setFormData({ name: '', floorId: '1', capacity: '' })
    setErrors({})
    setIsFloorDropdownOpen(false)
    setSubmitError(null)
  }

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof AddTableFormData, string>> = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Vui lòng nhập tên bàn'
    }

    if (!formData.capacity.trim()) {
      newErrors.capacity = 'Vui lòng nhập số chỗ ngồi'
    } else {
      const capacityNum = parseInt(formData.capacity)
      if (isNaN(capacityNum) || capacityNum <= 0) {
        newErrors.capacity = 'Số chỗ ngồi không hợp lệ'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const createTableMutation = useMutation({
    mutationFn: async () => {
      setSubmitError(null)
      return tablesService.create({
        number: formData.name.trim(),
        floorId: parseInt(formData.floorId) || 1,
        capacity: parseInt(formData.capacity) || 0,
      })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tables'] })
      handleCloseModal()
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ??
        err?.message ??
        'Không thể thêm bàn. Vui lòng thử lại.'
      setSubmitError(String(msg))
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    if (isEditingMode) {
      editTableMutation.mutate()
    } else {
      createTableMutation.mutate()
    }
  }

  const handleInputChange = (field: keyof AddTableFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  const handleEdit = (id: string) => {
    const table = tablesQuery.data?.find((t) => t.id === id)
    if (!table) return

    setIsEditingMode(true)
    setEditingTableId(id)
    setFormData({
      name: table.name,
      floorId: table.area.replace('floor', ''),
      capacity: String(table.capacity),
    })
    setErrors({})
    setSubmitError(null)
    setIsModalOpen(true)
  }

  const handleDelete = (id: string) => {
    if (confirm('Bạn có chắc chắn muốn xóa bàn này?')) {
      deleteTableMutation.mutate(id)
    }
  }

  const editTableMutation = useMutation({
    mutationFn: async () => {
      setSubmitError(null)
      if (!editingTableId) throw new Error('Không tìm thấy ID bàn')
      return tablesService.update(editingTableId, {
        number: formData.name.trim(),
        floorId: parseInt(formData.floorId) || 1,
        capacity: parseInt(formData.capacity) || 0,
      })
    },
    onSuccess: async () => {
      setEditSuccess('Cập nhật bàn thành công!')
      await queryClient.invalidateQueries({ queryKey: ['tables'] })
      handleCloseModal()
      setTimeout(() => setEditSuccess(null), 3000)
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ??
        err?.message ??
        'Không thể cập nhật bàn. Vui lòng thử lại.'
      setSubmitError(String(msg))
    },
  })

  const deleteTableMutation = useMutation({
    mutationFn: async (id: string) => {
      setDeleteError(null)
      return tablesService.delete(id)
    },
    onSuccess: async () => {
      setDeleteSuccess('Xóa bàn thành công!')
      await queryClient.invalidateQueries({ queryKey: ['tables'] })
      setTimeout(() => setDeleteSuccess(null), 3000)
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ??
        err?.message ??
        'Không thể xóa bàn. Vui lòng thử lại.'
      setDeleteError(String(msg))
    },
  })

  return (
    <div>
      <Header title="Sơ đồ bàn" />
      
      <div className="p-8">
        {/* Toast notifications */}
        {editSuccess && (
          <div className="fixed top-4 right-4 z-50 bg-green-50 border border-green-200 rounded-lg px-4 py-3 text-sm text-green-700 shadow-lg animate-in fade-in slide-in-from-top">
            ✓ {editSuccess}
          </div>
        )}

        {deleteSuccess && (
          <div className="fixed top-4 right-4 z-50 bg-green-50 border border-green-200 rounded-lg px-4 py-3 text-sm text-green-700 shadow-lg animate-in fade-in slide-in-from-top">
            ✓ {deleteSuccess}
          </div>
        )}

        {deleteError && (
          <div className="fixed top-4 right-4 z-50 bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700 shadow-lg animate-in fade-in slide-in-from-top">
            ✕ {deleteError}
          </div>
        )}

        {/* Quản lý bàn Section */}
        <div className="mb-6">
          {/* Title and Add Button Row */}
          <div className="flex items-center justify-between mb-4" style={{ minHeight: '60px' }}>
            <div>
              <h2 className="text-lg font-semibold text-gray-800 mb-2">
                Quản lý bàn và khu vực
              </h2>
              <p className="text-sm text-gray-600">
                Quản lý bàn và khu vực ({totalTables} bàn)
              </p>
            </div>
            
            {/* Add Table Button */}
            <button
              type="button"
              onClick={handleAddTable}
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
              <span>Thêm bàn</span>
            </button>
          </div>
        </div>

        {/* Table Areas */}
        <div className="space-y-6">
          {tablesQuery.isLoading ? (
            <div className="bg-white border border-gray-200 rounded-lg p-6 text-center text-gray-500">
              Đang tải dữ liệu...
            </div>
          ) : tablesQuery.isError ? (
            <div className="bg-white border border-gray-200 rounded-lg p-6 text-center text-red-600">
              Không thể tải danh sách bàn. Vui lòng kiểm tra API `http://172.31.114.119:3000/tables`.
            </div>
          ) : tableAreas.length === 0 ? (
            <div className="bg-white border border-gray-200 rounded-lg p-6 text-center text-gray-500">
              Chưa có bàn nào
            </div>
          ) : (
            tableAreas.map((area) => (
            <div key={area.id} className="bg-white border border-gray-200 rounded-lg p-6">
              <h3 className="text-base font-semibold text-gray-800 mb-4">
                {area.name} ({area.tables.length} bàn)
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {area.tables.map((table) => (
                  <TableCard
                    key={table.id}
                    table={table}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </div>
            ))
          )}
        </div>
      </div>

      {/* Add/Edit Table Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={isEditingMode ? 'Chỉnh sửa bàn' : 'Thêm bàn mới'}
        size="sm"
      >
        <form onSubmit={handleSubmit} className="flex flex-col">
          <div className="space-y-3 flex-1">
            {/* Tên bàn */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tên bàn <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Ví dụ: B01, VIP01"
                className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                  errors.name ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-500">{errors.name}</p>
              )}
            </div>

            {/* Tầng */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tầng <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsFloorDropdownOpen(!isFloorDropdownOpen)}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white text-left flex items-center justify-between"
                >
                  <span>
                    {floorOptions.find((opt) => opt.value === formData.floorId)?.label}
                  </span>
                  <ChevronDown
                    size={20}
                    className={`text-gray-400 transition-transform ${
                      isFloorDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isFloorDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setIsFloorDropdownOpen(false)}
                    />
                    <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg">
                      {floorOptions.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => {
                            handleInputChange('floorId', option.value)
                            setIsFloorDropdownOpen(false)
                          }}
                          className={`w-full px-4 py-2.5 text-left hover:bg-gray-50 transition-colors first:rounded-t-lg last:rounded-b-lg ${
                            formData.floorId === option.value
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

            {/* Số chỗ ngồi */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Số chỗ ngồi <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.capacity}
                onChange={(e) => {
                  const value = e.target.value.replace(/[^\d]/g, '')
                  handleInputChange('capacity', value)
                }}
                placeholder="Nhập số chỗ ngồi"
                className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                  errors.capacity ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.capacity && (
                <p className="mt-1 text-sm text-red-500">{errors.capacity}</p>
              )}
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
              disabled={createTableMutation.isPending || editTableMutation.isPending}
              className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={createTableMutation.isPending || editTableMutation.isPending}
              style={{
                padding: '10px 24px',
                backgroundColor: (createTableMutation.isPending || editTableMutation.isPending) ? '#fb923c' : '#f97316',
                color: 'white',
                borderRadius: '8px',
                border: 'none',
                cursor: (createTableMutation.isPending || editTableMutation.isPending) ? 'not-allowed' : 'pointer',
                fontSize: '14px',
                fontWeight: '500',
                opacity: (createTableMutation.isPending || editTableMutation.isPending) ? 0.7 : 1
              }}
              onMouseEnter={(e) => {
                if (!createTableMutation.isPending && !editTableMutation.isPending) e.currentTarget.style.backgroundColor = '#ea580c'
              }}
              onMouseLeave={(e) => {
                if (!createTableMutation.isPending && !editTableMutation.isPending) e.currentTarget.style.backgroundColor = '#f97316'
              }}
            >
              {createTableMutation.isPending ? 'Đang thêm...' : editTableMutation.isPending ? 'Đang cập nhật...' : isEditingMode ? 'Cập nhật' : 'Thêm bàn'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

'use client'

import { Table } from '@/types'
import { Edit, Trash2, Users, Square } from 'lucide-react'

interface TableCardProps {
  table: Table
  onEdit: (id: string) => void
  onDelete: (id: string) => void
}

export default function TableCard({ table, onEdit, onDelete }: TableCardProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">{table.name}</h3>
          <div className="flex items-center gap-1.5 text-sm text-gray-600">
            <Users size={16} className="text-gray-400" />
            <span>{table.capacity} chỗ ngồi</span>
          </div>
        </div>
        <Square size={32} className="text-gray-300" strokeWidth={1.5} />
      </div>
      
      <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
        <button
          onClick={() => onEdit(table.id)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors text-sm font-medium"
        >
          <Edit size={14} />
          <span>Sửa</span>
        </button>
        <button
          onClick={() => onDelete(table.id)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-red-600 bg-red-50 hover:bg-red-100 rounded-md transition-colors text-sm font-medium"
        >
          <Trash2 size={14} />
          <span>Xóa</span>
        </button>
      </div>
    </div>
  )
}


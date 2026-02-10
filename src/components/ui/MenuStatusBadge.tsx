import { cn } from '@/lib/utils'
import { MenuStatus } from '@/types'
import { XCircle } from 'lucide-react'

interface MenuStatusBadgeProps {
  status: MenuStatus
}

const statusStyles: Record<MenuStatus, string> = {
  available: 'bg-green-50 text-green-600 border-green-200',
  out_of_stock: 'bg-red-50 text-red-600 border-red-200',
  hidden: 'bg-gray-50 text-gray-600 border-gray-200',
}

const statusLabels: Record<MenuStatus, string> = {
  available: 'Còn món',
  out_of_stock: 'Hết món',
  hidden: 'Tạm ẩn',
}

export default function MenuStatusBadge({ status }: MenuStatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border',
        statusStyles[status]
      )}
    >
      {status === 'out_of_stock' && <XCircle size={14} />}
      {statusLabels[status]}
    </span>
  )
}


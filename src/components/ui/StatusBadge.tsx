import { cn } from '@/lib/utils'

interface StatusBadgeProps {
  status: 'active' | 'inactive'
}

const statusStyles = {
  active: 'bg-green-50 text-green-600 border-green-200',
  inactive: 'bg-gray-50 text-gray-600 border-gray-200',
}

const statusLabels = {
  active: 'Hoạt động',
  inactive: 'Vô hiệu',
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium border',
        statusStyles[status]
      )}
    >
      {statusLabels[status]}
    </span>
  )
}


import { cn } from '@/lib/utils'
import { StaffRole } from '@/types'

interface RoleBadgeProps {
  role: StaffRole
}

const roleStyles: Record<StaffRole, string> = {
  server: 'bg-blue-50 text-blue-600 border-blue-200',
  kitchen: 'bg-orange-50 text-orange-600 border-orange-200',
  manager: 'bg-purple-50 text-purple-600 border-purple-200',
}

const roleLabels: Record<StaffRole, string> = {
  server: 'Phục vụ',
  kitchen: 'Bếp/Bar',
  manager: 'Quản lý',
}

export default function RoleBadge({ role }: RoleBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium border',
        roleStyles[role]
      )}
    >
      {roleLabels[role]}
    </span>
  )
}


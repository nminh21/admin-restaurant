import { cn } from '@/lib/utils'

type BadgeVariant = 'new' | 'processing' | 'completed'

interface BadgeProps {
  variant: BadgeVariant
  children: React.ReactNode
}

const variantStyles: Record<BadgeVariant, string> = {
  new: 'bg-blue-50 text-blue-600 border-blue-200',
  processing: 'bg-yellow-50 text-yellow-600 border-yellow-200',
  completed: 'bg-green-50 text-green-600 border-green-200',
}

const variantLabels: Record<BadgeVariant, string> = {
  new: 'Mới',
  processing: 'Đang làm',
  completed: 'Hoàn tất',
}

export default function Badge({ variant, children }: BadgeProps) {
  return (
    <span className={cn(
      'inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium border',
      variantStyles[variant]
    )}>
      {children || variantLabels[variant]}
    </span>
  )
}
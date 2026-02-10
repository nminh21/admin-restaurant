import { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StatCardProps {
  title: string
  value: string | number
  icon: LucideIcon
  trend?: {
    value: number
    isPositive: boolean
  }
  iconBgColor?: string
  iconColor?: string
}

export default function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  iconBgColor = 'bg-blue-50',
  iconColor = 'text-blue-500'
}: StatCardProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className={cn('w-12 h-12 rounded-lg flex items-center justify-center', iconBgColor)}>
          <Icon size={24} className={iconColor} />
        </div>
        
        {trend && (
          <div className={cn(
            'px-2 py-1 rounded-md text-xs font-medium',
            trend.isPositive 
              ? 'bg-green-50 text-green-600' 
              : 'bg-red-50 text-red-600'
          )}>
            {trend.isPositive ? '+' : ''}{trend.value}%
          </div>
        )}
      </div>
      
      <div>
        <p className="text-sm text-gray-500 mb-1">{title}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
      </div>
    </div>
  )
}
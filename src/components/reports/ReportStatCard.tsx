'use client'

interface ReportStatCardProps {
  title: string
  value: string | number
  subtitle?: string
  trend?: {
    value: number
    isPositive: boolean
  }
}

export default function ReportStatCard({
  title,
  value,
  subtitle,
  trend,
}: ReportStatCardProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="mb-4">
        <p className="text-sm text-gray-600 mb-1">{title}</p>
        <p className="text-3xl font-bold text-gray-900">{value}</p>
      </div>
      
      {subtitle && (
        <p className="text-sm text-gray-500 mb-2">{subtitle}</p>
      )}
      
      {trend && (
        <div className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium ${
          trend.isPositive 
            ? 'bg-green-50 text-green-600' 
            : 'bg-red-50 text-red-600'
        }`}>
          {trend.isPositive ? '+' : ''}{trend.value}%
        </div>
      )}
    </div>
  )
}


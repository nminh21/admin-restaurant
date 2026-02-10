'use client'

import { useMemo, useState } from 'react'
import Header from '@/components/layout/Header'
import ReportStatCard from '@/components/reports/ReportStatCard'
import { Download, Calendar } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import {
  endOfDay,
  endOfMonth,
  endOfYear,
  format,
  startOfDay,
  startOfMonth,
  startOfYear,
} from 'date-fns'
import { vi } from 'date-fns/locale'
import { useQuery } from '@tanstack/react-query'
import { ordersService } from '@/lib/api'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'

type FilterType = 'hour' | 'day' | 'month'

interface RevenueResponse {
  revenue: {
    totalOrder: number
    totalAmount: number
    avgAmount: number
  }
  data: Array<{
    label: string
    value: number
  }>
  topSelling: Array<{
    id: number
    name: string
    quantity: number
    totalRevenue: number
  }>
}

export default function ReportsPage() {
  const [filterType, setFilterType] = useState<FilterType>('day')
  const today = format(new Date(), 'yyyy-MM-dd')
  const thisMonth = format(new Date(), 'yyyy-MM')
  const thisYear = String(new Date().getFullYear())

  // Picker values
  const [selectedDate, setSelectedDate] = useState<string>(today) // for hour
  const [selectedMonth, setSelectedMonth] = useState<string>(thisMonth) // for day (month range)
  const [selectedYear, setSelectedYear] = useState<string>(thisYear) // for month (year range)

  const handleExportCSV = () => {
    // TODO: Implement CSV export
    console.log('Export CSV')
  }

  const handleExportPDF = () => {
    // TODO: Implement PDF export
    console.log('Export PDF')
  }

  const computedRange = useMemo(() => {
    // API expects: startDate, endDate, type(hour/day/month)
    // Requirements:
    // - hour: 00:00 → 23:59 of selected day
    // - day: 00:00 day 1 → 23:59 last day of selected month
    // - month: 00:00 Jan 1 → 23:59 Dec 31 of selected year
    if (filterType === 'hour') {
      const d = new Date(`${selectedDate}T00:00:00`)
      return {
        type: 'hour' as const,
        start: startOfDay(d),
        end: endOfDay(d),
      }
    }

    if (filterType === 'day') {
      const d = new Date(`${selectedMonth}-01T00:00:00`)
      return {
        type: 'day' as const,
        start: startOfMonth(d),
        end: endOfMonth(d),
      }
    }

    // month
    const y = Number(selectedYear) || new Date().getFullYear()
    const d = new Date(`${y}-01-01T00:00:00`)
    return {
      type: 'month' as const,
      start: startOfYear(d),
      end: endOfYear(d),
    }
  }, [filterType, selectedDate, selectedMonth, selectedYear])

  const apiParams = useMemo(() => {
    // Send with timezone offset (more robust than UTC-only for "00:00 → 23:59")
    const startDate = format(computedRange.start, "yyyy-MM-dd'T'HH:mm:ss.SSSxxx")
    const endDate = format(computedRange.end, "yyyy-MM-dd'T'HH:mm:ss.SSSxxx")
    return { startDate, endDate, type: computedRange.type }
  }, [computedRange])

  const revenueQuery = useQuery({
    queryKey: ['orders-revenue', apiParams],
    queryFn: async () => {
      const res = await ordersService.getRevenue(apiParams)
      return res.data as RevenueResponse
    },
  })

  const formattedStart = format(computedRange.start, 'dd/MM/yyyy', { locale: vi })
  const formattedEnd = format(computedRange.end, 'dd/MM/yyyy', { locale: vi })
  const typeLabel = filterType === 'hour' ? 'Theo giờ' : filterType === 'day' ? 'Theo ngày' : 'Theo tháng'

  return (
    <div>
      <Header title="Báo cáo" />
      
      <div className="p-8">
        {/* Header Section */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-sm text-gray-600">
                Thống kê doanh thu và đơn hàng - {formattedStart} → {formattedEnd} ({typeLabel})
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleExportCSV}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors text-sm font-medium"
              >
                <Download size={18} />
                <span>Xuất CSV</span>
              </button>
              <button
                onClick={handleExportPDF}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 16px',
                  backgroundColor: '#f97316',
                  color: 'white',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '500'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#ea580c'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#f97316'
                }}
              >
                <Download size={18} />
                <span>Xuất PDF</span>
              </button>
            </div>
          </div>
        </div>

        {/* Filters Section */}
        <div className="mb-6 bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-4 mb-4">
            <span className="text-sm font-medium text-gray-700">Bộ lọc:</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFilterType('hour')}
                className="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                style={
                  filterType === 'hour'
                    ? {
                        backgroundColor: '#f97316',
                        color: 'white',
                      }
                    : {
                        backgroundColor: '#f3f4f6',
                        color: '#374151',
                      }
                }
                onMouseEnter={(e) => {
                  if (filterType !== 'hour') {
                    e.currentTarget.style.backgroundColor = '#e5e7eb'
                  }
                }}
                onMouseLeave={(e) => {
                  if (filterType !== 'hour') {
                    e.currentTarget.style.backgroundColor = '#f3f4f6'
                  }
                }}
              >
                Theo ngày
              </button>
              <button
                onClick={() => setFilterType('day')}
                className="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                style={
                  filterType === 'day'
                    ? {
                        backgroundColor: '#f97316',
                        color: 'white',
                      }
                    : {
                        backgroundColor: '#f3f4f6',
                        color: '#374151',
                      }
                }
                onMouseEnter={(e) => {
                  if (filterType !== 'day') {
                    e.currentTarget.style.backgroundColor = '#e5e7eb'
                  }
                }}
                onMouseLeave={(e) => {
                  if (filterType !== 'day') {
                    e.currentTarget.style.backgroundColor = '#f3f4f6'
                  }
                }}
              >
                Theo tháng
              </button>
              <button
                onClick={() => setFilterType('month')}
                className="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                style={
                  filterType === 'month'
                    ? {
                        backgroundColor: '#f97316',
                        color: 'white',
                      }
                    : {
                        backgroundColor: '#f3f4f6',
                        color: '#374151',
                      }
                }
                onMouseEnter={(e) => {
                  if (filterType !== 'month') {
                    e.currentTarget.style.backgroundColor = '#e5e7eb'
                  }
                }}
                onMouseLeave={(e) => {
                  if (filterType !== 'month') {
                    e.currentTarget.style.backgroundColor = '#f3f4f6'
                  }
                }}
              >
                Theo năm
              </button>
            </div>
          </div>
          
          {/* Pickers change by type */}
          {filterType === 'hour' && (
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-700">Chọn ngày:</span>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>
              <p className="text-xs text-gray-500">Tự động lấy từ 00:00 đến 23:59</p>
            </div>
          )}

          {filterType === 'day' && (
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-700">Chọn tháng:</span>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type="month"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>
              <p className="text-xs text-gray-500">Tự động lấy từ 00:00 ngày 1 đến 23:59 ngày cuối tháng</p>
            </div>
          )}

          {filterType === 'month' && (
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-700">Chọn năm:</span>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type="number"
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    min={2000}
                    max={2100}
                    className="pl-10 pr-4 py-2 w-32 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>
              <p className="text-xs text-gray-500">Tự động lấy từ 00:00 01/01 đến 23:59 31/12</p>
            </div>
          )}
        </div>

        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <ReportStatCard
            title="Tổng số đơn"
            value={(revenueQuery.data?.revenue.totalOrder ?? 0).toLocaleString('vi-VN')}
            subtitle="Trong khoảng đã chọn"
          />
          <ReportStatCard
            title="Tổng doanh thu"
            value={formatCurrency(revenueQuery.data?.revenue.totalAmount ?? 0)}
            subtitle="Trong khoảng đã chọn"
          />
          <ReportStatCard
            title="Giá trị đơn trung bình"
            value={formatCurrency(Math.round(revenueQuery.data?.revenue.avgAmount ?? 0))}
            subtitle="Trung bình mỗi đơn"
          />
        </div>

        {/* Charts and Lists Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue by Hour Chart */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Doanh thu ({typeLabel})
            </h3>
            <div className="h-64">
              {revenueQuery.isLoading ? (
                <div className="h-full flex items-center justify-center text-gray-500">
                  Đang tải dữ liệu...
                </div>
              ) : revenueQuery.isError ? (
                <div className="h-full flex items-center justify-center text-red-600">
                  Không thể tải dữ liệu biểu đồ. Vui lòng kiểm tra API `http://172.31.114.119:3000/orders/revenue`.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueQuery.data?.data ?? []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f97316" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                    <Tooltip
                      formatter={(value: any) => formatCurrency(Number(value) || 0)}
                      labelStyle={{ fontSize: 12 }}
                    />
                    <Area type="monotone" dataKey="value" stroke="#f97316" fill="url(#colorRevenue)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Top Selling Dishes */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Top món bán chạy
            </h3>
            <div className="space-y-4">
              {(revenueQuery.data?.topSelling ?? []).map((dish, index) => (
                <div
                  key={dish.id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span
                        className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold"
                        style={{ backgroundColor: '#f97316', color: 'white' }}
                      >
                        {index + 1}
                      </span>
                      <span className="text-sm font-medium text-gray-900">
                        {dish.name}
                      </span>
                    </div>
                    <div className="ml-11 text-xs text-gray-600">
                      {dish.quantity.toLocaleString('vi-VN')} món • {formatCurrency(dish.totalRevenue)}
                    </div>
                  </div>
                </div>
              ))}

              {!revenueQuery.isLoading && !revenueQuery.isError && (revenueQuery.data?.topSelling?.length ?? 0) === 0 && (
                <div className="px-2 py-8 text-center text-gray-500">
                  Chưa có dữ liệu
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

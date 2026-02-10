'use client'

import { useQuery } from '@tanstack/react-query'
import Header from '@/components/layout/Header'
import StatCard from '@/components/dashboard/StatCard'
import RecentOrdersTable from '@/components/dashboard/RecentOrdersTable'
import { ShoppingBag, DollarSign, Users, TrendingUp } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { Order } from '@/types'
import { ordersService } from '@/lib/api'

type ApiOrderStatus = 'PAID' | 'COMPLETED' | 'PENDING' | 'IN_PROGRESS' | 'COMFIRMED'

interface OrdersOverviewResponse {
  totalOrders: number
  totalRevenue: number
  averageOrderValue: number
  activeTables: number
  recentOrders: Array<{
    id: number
    tableName: string
    totalAmount: number
    status: ApiOrderStatus | string
    createdAt: string
    itemCount: number
  }>
}

function mapOrderStatus(status: string): Order['status'] {
  const s = String(status || '').toUpperCase()
  if (s === 'PAID' || s === 'COMPLETED') return 'completed'
  if (s === 'IN_PROGRESS') return 'processing'
  // includes PENDING, COMFIRMED (typo), others
  return 'new'
}

export default function OverviewPage() {
  const overviewQuery = useQuery({
    queryKey: ['orders-overview'],
    queryFn: async () => {
      const res = await ordersService.getOverview()
      return res.data as OrdersOverviewResponse
    },
  })

  if (overviewQuery.isLoading) {
    return (
      <div>
        <Header title="Tổng quan" />
        <div className="p-8 flex items-center justify-center h-96">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-500">Đang tải dữ liệu...</p>
          </div>
        </div>
      </div>
    )
  }

  if (overviewQuery.isError || !overviewQuery.data) {
    return (
      <div>
        <Header title="Tổng quan" />
        <div className="p-8 flex items-center justify-center h-96">
          <div className="text-center">
            <p className="text-red-600 mb-2">Không thể tải dữ liệu tổng quan.</p>
            <p className="text-gray-500">Vui lòng kiểm tra API `http://172.31.114.119:3000/orders`.</p>
          </div>
        </div>
      </div>
    )
  }

  const data = overviewQuery.data
  const recentOrders: Order[] = (data.recentOrders ?? []).map((o) => ({
    id: o.id,
    orderCode: `#${o.id}`,
    tableNumber: o.tableName,
    dishCount: o.itemCount,
    totalAmount: o.totalAmount,
    status: mapOrderStatus(o.status),
    createdAt: o.createdAt,
  }))

  return (
    <div>
      <Header title="Tổng quan" />
      
      <div className="p-8 space-y-6">
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Tổng số đơn"
            value={data.totalOrders}
            icon={ShoppingBag}
            iconBgColor="bg-blue-50"
            iconColor="text-blue-500"
          />
          
          <StatCard
            title="Tổng doanh thu"
            value={formatCurrency(data.totalRevenue)}
            icon={DollarSign}
            iconBgColor="bg-yellow-50"
            iconColor="text-yellow-500"
          />
          
          <StatCard
            title="Bàn đang hoạt động"
            value={data.activeTables}
            icon={Users}
            iconBgColor="bg-green-50"
            iconColor="text-green-500"
          />
          
          <StatCard
            title="Giá trị đơn TB"
            value={formatCurrency(Math.round(data.averageOrderValue))}
            icon={TrendingUp}
            iconBgColor="bg-purple-50"
            iconColor="text-purple-500"
          />
        </div>

        {/* Recent Orders Table */}
        <RecentOrdersTable orders={recentOrders} />
      </div>
    </div>
  )
}
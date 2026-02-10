export interface Order {
  // legacy fields (some screens may use these)
  id: string | number
  tableId?: string
  tableName?: string
  items?: OrderItem[]
  total?: number

  // overview table fields (RecentOrdersTable)
  orderCode?: string
  tableNumber?: string
  dishCount?: number
  totalAmount?: number

  status: 'new' | 'processing' | 'completed'
  createdAt: string
  updatedAt?: string
}

export interface OrderItem {
  id: string
  menuItemId: string
  name: string
  quantity: number
  price: number
  notes?: string
}

export interface DashboardStats {
  todayOrders: number
  todayRevenue: number
  activeTables: number
  averageOrderValue: number
  orderGrowth: number
  revenueGrowth: number
}

export type StaffRole = 'server' | 'kitchen' | 'manager'
export type StaffStatus = 'active' | 'inactive'

export interface Staff {
  id: string
  name: string
  account: string
  role: StaffRole
  status: StaffStatus
  lastActivity: string
  avatar?: string
}

export type MenuCategory = 'main' | 'appetizer' | 'drink' | 'dessert'
export type MenuStatus = 'available' | 'out_of_stock' | 'hidden'

export interface MenuItem {
  id: string
  name: string
  category: MenuCategory
  price: number
  status: MenuStatus
  description?: string
  image?: string
}

export interface Table {
  id: string
  name: string
  area: string
  capacity: number
  status?: 'available' | 'occupied' | 'reserved'
}

export interface TableArea {
  id: string
  name: string
  tables: Table[]
}


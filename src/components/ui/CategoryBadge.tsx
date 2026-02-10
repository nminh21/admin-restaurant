import { cn } from '@/lib/utils'
import { MenuCategory } from '@/types'

interface CategoryBadgeProps {
  category: MenuCategory
}

const categoryLabels: Record<MenuCategory, string> = {
  main: 'Món chính',
  appetizer: 'Khai vị',
  drink: 'Đồ uống',
  dessert: 'Tráng miệng',
}

export default function CategoryBadge({ category }: CategoryBadgeProps) {
  return (
    <span className="text-sm text-gray-700">
      {categoryLabels[category]}
    </span>
  )
}


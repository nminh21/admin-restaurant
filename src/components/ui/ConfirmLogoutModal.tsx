'use client'

import { LogOut } from 'lucide-react'
import Modal from './Modal'

interface ConfirmLogoutModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
}

export default function ConfirmLogoutModal({
  isOpen,
  onClose,
  onConfirm,
}: ConfirmLogoutModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Xác nhận đăng xuất" size="sm">
      <div className="flex flex-col items-center text-center">
        {/* Icon */}
        <div className="w-16 h-16 bg-primary-500 rounded-lg flex items-center justify-center mb-4">
          <LogOut size={32} className="text-white" />
        </div>

        {/* Message */}
        <p className="text-gray-700 mb-6">
          Bạn có chắc chắn muốn đăng xuất khỏi tài khoản?
        </p>

        {/* Buttons */}
        <div className="flex items-center justify-end gap-3 w-full">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors font-medium"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onConfirm}
            style={{
              padding: '10px 24px',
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
            Đăng xuất
          </button>
        </div>
      </div>
    </Modal>
  )
}


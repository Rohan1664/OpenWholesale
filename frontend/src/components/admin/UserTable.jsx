import { useState } from 'react'
import { FiEye, FiUser } from 'react-icons/fi'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'
import Modal from '../common/Modal'

const UserTable = ({ users, title }) => {
  const [selectedUser, setSelectedUser] = useState(null)

  return (
    <>
      <div className="bg-white rounded-xl shadow-soft border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-cream">
              <tr className="text-left text-sm text-secondary">
                <th className="px-6 py-3">{title}</th>
                <th className="px-6 py-3">Phone</th>
                <th className="px-6 py-3">Orders</th>
                <th className="px-6 py-3">Total Spent</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user._id} className="border-t border-border hover:bg-cream-light">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-cream rounded-full flex items-center justify-center">
                        <FiUser className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{user.name}</p>
                        <p className="text-xs text-secondary">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm">{user.phone}</td>
                  <td className="px-6 py-4 text-sm">{user.totalOrders || 0}</td>
                  <td className="px-6 py-4 text-sm">{formatCurrency(user.totalSpent || 0)}</td>
                  <td className="px-6 py-4">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      user.isActive ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => setSelectedUser(user)}
                      className="p-2 text-secondary hover:text-primary"
                    >
                      <FiEye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={!!selectedUser}
        onClose={() => setSelectedUser(null)}
        title="User Details"
      >
        {selectedUser && (
          <div className="space-y-4">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-cream rounded-full flex items-center justify-center">
                <FiUser className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">{selectedUser.name}</h3>
                <p className="text-sm text-secondary">{selectedUser.email}</p>
              </div>
            </div>
            <div>
              <p className="text-sm text-secondary">Phone</p>
              <p className="font-medium">{selectedUser.phone}</p>
            </div>
            <div>
              <p className="text-sm text-secondary">Member Since</p>
              <p className="font-medium">{formatDate(selectedUser.createdAt)}</p>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}

export default UserTable
import Modal from '../common/Modal'

const AdminEntityModal = ({ isOpen, onClose, title, children, size = 'xl', panelClassName = '', bodyClassName = '' }) => (
  <Modal isOpen={isOpen} onClose={onClose} title={title} size={size} panelClassName={panelClassName} bodyClassName={bodyClassName}>
    {children}
  </Modal>
)

export default AdminEntityModal

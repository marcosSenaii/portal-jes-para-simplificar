import Modal from './Modal.jsx';
import Button from './Button.jsx';

/**
 * Modal de confirmação, usado sempre antes de ações destrutivas
 * (ex: excluir modalidade, equipe, jogo, etc.) em todas as sprints seguintes.
 */
export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Confirmar ação',
  message = 'Tem certeza que deseja continuar? Esta ação não poderá ser desfeita.',
  confirmLabel = 'Excluir',
  loading = false,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p>{message}</p>
    </Modal>
  );
}

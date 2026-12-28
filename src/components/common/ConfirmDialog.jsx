import Modal from './Modal.jsx';
import Button from './Button.jsx';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm action',
  message = 'Are you sure you want to continue? This action cannot be undone.',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  theme = 'light',
  loading = false,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? undefined : onClose}
      title={title}
      theme={theme}
      size="sm"
      footer={
        <>
          <Button variant="secondary" theme={theme} onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={variant} theme={theme} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className={`text-sm leading-relaxed ${theme === 'dark' ? 'text-public-muted' : 'text-slate-600'}`}>
        {message}
      </p>
    </Modal>
  );
}

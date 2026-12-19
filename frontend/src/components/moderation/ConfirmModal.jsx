import './ConfirmModal.css';
export default function ConfirmModal({ title, message, confirmText, onConfirm, onCancel, busy = false }) {
    return (
        <div className="confirm-modal">
            <div className="confirm-modal-content" onClick={(e) => e.stopPropagation()}>
                <h3 className="confirm-modal-title">{title}</h3>
                <p className="confirm-modal-message">{message}</p>
                <div className="confirm-modal-actions">
                    <button type="button" disabled={busy} className="confirm-modal-cancel" onClick={onCancel}>
                        Cancel
                    </button>
                    <button type="button" disabled={busy} className="confirm-modal-confirm" onClick={onConfirm}>
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}
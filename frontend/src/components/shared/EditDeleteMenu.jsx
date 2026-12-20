import { useRef, useState } from "react";
import { PiDotsThreeBold, PiPencilSimple, PiTrash } from "react-icons/pi";
import { useAuth } from "../../context/AuthContext";
import ConfirmModal from "../moderation/ConfirmModal";
import "./EditDeleteMenu.css";

export default function EditDeleteMenu({ label, url, message, onEdit, onDelete }) {
    const { token } = useAuth();
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const dialog = useRef(null);
    const trigger = useRef(null);
    const name = label.toLowerCase();

    async function remove() {
        setBusy(true);
        try {
            const response = await fetch(url, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });
            if (response.status !== 204) throw new Error();
            dialog.current.close();
            onDelete();
        } catch {
            setError(`Could not delete your ${name}. Try again.`);
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="edit-delete-menu"
            onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
            }}
            onKeyDown={event => {
                if (event.key === "Escape" && open) {
                    setOpen(false);
                    trigger.current.focus();
                }
            }}>
            <button ref={trigger} type="button" className="edit-delete-menu-trigger" aria-label={`${label} options`}
                aria-expanded={open} onClick={() => {
                    trigger.current.focus();
                    setOpen(!open);
                }}>
                <PiDotsThreeBold size={20} />
            </button>
            {open && (
                <div className="edit-delete-menu-dropdown" onMouseDown={event => event.preventDefault()}>
                    {onEdit && (
                        <button type="button" onClick={() => { setOpen(false); onEdit(); }}>
                            <PiPencilSimple size={18} /> Edit {label}
                        </button>
                    )}
                    <button type="button" onClick={() => {
                        setOpen(false);
                        setError("");
                        dialog.current.showModal();
                    }}>
                        <PiTrash size={18} /> Delete {label}
                    </button>
                </div>
            )}
            <dialog ref={dialog} aria-label={`Delete ${name}`}
                onCancel={event => { if (busy) event.preventDefault(); }}>
                <ConfirmModal
                    title={`Delete ${name}?`}
                    message={error ? <span role="alert">{error}</span> : message}
                    confirmText={busy ? "Deleting…" : "Delete"}
                    busy={busy}
                    onConfirm={remove}
                    onCancel={() => dialog.current.close()}
                />
            </dialog>
        </div>
    );
}

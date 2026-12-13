import LoginForm from "./LoginForm";
import SignupForm from "./SignupForm";
import "./AuthModal.css";

function AuthModal({ mode, onClose, onSwitchMode }) {
    return (
        <div className="auth-modal-overlay" onClick={onClose}>
            <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
                {mode === "login" ? (
                    <LoginForm
                        isCloseable
                        onClose={onClose}
                        onSwitch={() => onSwitchMode("signup")}
                    />
                ) : (
                    <SignupForm
                        isCloseable
                        onClose={onClose}
                        onSwitch={() => onSwitchMode("login")}
                    />
                )}
            </div>
        </div>
    );
}

export default AuthModal;
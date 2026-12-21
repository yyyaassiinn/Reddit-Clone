import { useState } from "react";
import LoginForm from "./LoginForm";
import SignupForm from "./SignupForm";
import PhoneAuthForm from "./PhoneAuthForm";
import "./AuthModal.css";

function AuthModal({ mode, onClose, onSwitchMode }) {
    const [previousMode, setPreviousMode] = useState("login");

    function handleOpenPhone(fromMode) {
        setPreviousMode(fromMode);
        onSwitchMode("phone");
    }

    return (
        <div className="auth-modal-overlay" onClick={onClose}>
            <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
                {mode === "phone" ? (
                    <PhoneAuthForm
                        isCloseable
                        onClose={onClose}
                        onBack={() => onSwitchMode(previousMode)}
                    />
                ) : mode === "login" ? (
                    <LoginForm
                        isCloseable
                        onClose={onClose}
                        onSwitch={() => onSwitchMode("signup")}
                        onPhone={() => handleOpenPhone("login")}
                    />
                ) : (
                    <SignupForm
                        isCloseable
                        onClose={onClose}
                        onSwitch={() => onSwitchMode("login")}
                        onPhone={() => handleOpenPhone("signup")}
                    />
                )}
            </div>
        </div>
    );
}

export default AuthModal;

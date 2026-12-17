import '../../App.css'
import { Link } from 'react-router-dom'
import { useState } from 'react'
import { FiSmartphone, FiLink, FiEye, FiEyeOff } from 'react-icons/fi'
import { FcGoogle } from 'react-icons/fc'
import { FaApple } from 'react-icons/fa'
import { LuX } from 'react-icons/lu'

function LoginForm({ isCloseable = false, onClose, onSwitch }) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isUsrAndPwValid = username.trim() !== '' && password.length >= 8 && /\d/.test(password);

    const handleSubmit = (event) => {
        event.preventDefault();
        if (emailRegex.test(username.trim())) {
            console.log('Email submitted:', username);
        } else {
            console.log('Username submitted:', username);
        }
        console.log('Password submitted:', password);
    }

    return (
        <form className="auth-card" onSubmit={handleSubmit}>
            {isCloseable && (
                <button type="button" className="close-btn" onClick={onClose} aria-label="Close">
                    <LuX size={20} />
                </button>
            )}

            <div className="card-top">
                <h1>Log In</h1>
                <p className="subtitle">
                    By continuing, you agree to our <a href='https://redditinc.com/policies/user-agreement' target='_blank'>User Agreement</a> and acknowledge that you understand the <a href='https://www.reddit.com/policies/privacy-policy' target='_blank'>Privacy Policy</a>.
                </p>

                <button type="button" className="oauth-btn">
                    <FiSmartphone className="oauth-icon" />
                    Continue with Phone Number
                </button>
                <button type="button" className="oauth-btn">
                    <FcGoogle className="oauth-icon" />
                    Continue with Google
                </button>
                <button type="button" className="oauth-btn">
                    <FaApple className="oauth-icon" />
                    Continue with Apple
                </button>
                <button type="button" className="oauth-btn">
                    <FiLink className="oauth-icon" />
                    Email me a one-time link
                </button>

                <div className="divider"><span>OR</span></div>

                <div className="input-group">
                    <input
                        type="text"
                        id="login-username"
                        placeholder=" "
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className='auth-input'
                        required
                    />
                    <label htmlFor="login-username" className="auth-label">
                        Email or username <span className="required">*</span>
                    </label>
                </div>

                <div className="input-group input-group--password">
                    <input
                        type={showPassword ? 'text' : 'password'}
                        id="login-password"
                        placeholder=" "
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className='auth-input'
                        required
                    />
                    <label htmlFor="login-password" className="auth-label">
                        Password <span className="required">*</span>
                    </label>
                    <button
                        type="button"
                        className="password-toggle"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                        {showPassword ? <FiEyeOff /> : <FiEye />}
                    </button>
                </div>

                <button type="button" className="forgot-link">Forgot password?</button>

                <p className="switch-text">
                    New to Reddit?{" "}
                    {onSwitch ? (
                        <button type="button" className="switch-link" onClick={onSwitch}>Sign Up</button>
                    ) : (
                        <Link to="/signup">Sign Up</Link>
                    )}
                </p>
            </div>

            <button type="submit" className="submit-btn" disabled={!isUsrAndPwValid}>
                Log In
            </button>
        </form>
    )
}

export default LoginForm
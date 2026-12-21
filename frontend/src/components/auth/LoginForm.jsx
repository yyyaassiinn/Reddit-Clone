import '../../App.css'
import { Link, useNavigate } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'
import { useState } from 'react'
import { FiSmartphone, FiLink, FiEye, FiEyeOff } from 'react-icons/fi'
import { FaApple } from 'react-icons/fa'
import { LuX } from 'react-icons/lu'
import { useAuth } from '../../context/AuthContext'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8888';

function LoginForm({ isCloseable = false, onClose, onSwitch, onPhone }) {
    const navigate = useNavigate();
    const { loginSession } = useAuth();
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [googleSignupToken, setGoogleSignupToken] = useState('');
    const [googleUsername, setGoogleUsername] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const isFormValid = identifier.trim() !== '' && password.length >= 8;
    const isGoogleUsernameValid = googleUsername.trim().length >= 3 && googleUsername.trim().length <= 20;

    async function handleSubmit(event) {
        event.preventDefault();
        if (!isFormValid || loading) return;

        setError('');
        setLoading(true);
        try {
            const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    identifier: identifier.trim(),
                    password,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error || 'Invalid username/email or password.');
                return;
            }
            loginSession(data.accessToken, data.user);
            onClose?.();
            navigate('/');
        } catch {
            setError('Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    }

    async function handleGoogleSuccess(credentialResponse) {
        if (!credentialResponse?.credential || loading) return;
        setError('');
        setLoading(true);
        try {
            const res = await fetch(`${API_BASE_URL}/api/auth/google`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ credential: credentialResponse.credential }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error || 'Unable to log in with Google.');
                return;
            }
            if (data.needsUsername && data.googleSignupToken) {
                setGoogleSignupToken(data.googleSignupToken);
                setGoogleUsername(data.suggestedUsername || '');
                return;
            }
            loginSession(data.accessToken, data.user);
            onClose?.();
            navigate('/');
        } catch {
            setError('Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    }

    async function handleCompleteGoogleSignup(event) {
        event.preventDefault();
        if (!isGoogleUsernameValid || loading) return;

        setError('');
        setLoading(true);
        try {
            const res = await fetch(`${API_BASE_URL}/api/auth/google/complete`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    googleSignupToken,
                    username: googleUsername.trim(),
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error || 'Unable to complete Google signup.');
                return;
            }
            loginSession(data.accessToken, data.user);
            onClose?.();
            navigate('/');
        } catch {
            setError('Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    }

    if (googleSignupToken) {
        return (
            <form className="auth-card" onSubmit={handleCompleteGoogleSignup}>
                <button
                    type="button"
                    className="back-btn"
                    aria-label="Go back"
                    onClick={() => {
                        setError('');
                        setGoogleSignupToken('');
                    }}
                >
                    ←
                </button>
                {isCloseable && (
                    <button type="button" className="close-btn" onClick={onClose} aria-label="Close">
                        <LuX size={20} />
                    </button>
                )}
                <div className="card-top">
                    <h1>Create your username</h1>
                    <p className="subtitle">
                        Reddit is anonymous, so your username is what you&apos;ll go by here. Choose wisely—because once you get a name, you can&apos;t change it.
                    </p>
                    <div className="input-group">
                        <input
                            key="google-login-username"
                            type="text"
                            id="google-username"
                            autoComplete="username"
                            placeholder=" "
                            value={googleUsername}
                            onChange={(e) => setGoogleUsername(e.target.value)}
                            className='auth-input'
                            minLength={3}
                            maxLength={20}
                            required
                        />
                        <label htmlFor="google-username" className="auth-label">
                            Username<span className="required">*</span>
                        </label>
                    </div>
                    {error && <p className="error-text">{error}</p>}
                </div>
                <button type="submit" className="submit-btn" disabled={!isGoogleUsernameValid || loading}>
                    {loading ? 'Creating account...' : 'Continue'}
                </button>
            </form>
        );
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
                    By continuing, you agree to our <a href='https://redditinc.com/policies/user-agreement' target='_blank' rel='noreferrer'>User Agreement</a> and acknowledge that you understand the <a href='https://www.reddit.com/policies/privacy-policy' target='_blank' rel='noreferrer'>Privacy Policy</a>.
                </p>

                <button
                    type="button"
                    className="oauth-btn"
                    onClick={() => {
                        if (onPhone) {
                            onPhone();
                        } else {
                            onClose?.();
                            navigate('/phone');
                        }
                    }}
                >
                    <FiSmartphone className="oauth-icon" />
                    Continue with Phone Number
                </button>
                <div style={{ alignSelf: 'center' }}>
                    <GoogleLogin
                        onSuccess={handleGoogleSuccess}
                        onError={() => setError('Google sign-in failed. Please try again.')}
                        shape="pill"
                        text="continue_with"
                        width="320"
                    />
                </div>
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
                        id="login-identifier"
                        autoComplete="username"
                        placeholder=" "
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        className='auth-input'
                        required
                    />
                    <label htmlFor="login-identifier" className="auth-label">
                        Email or Username<span className="required">*</span>
                    </label>
                </div>

                <div className="input-group input-group--password">
                    <input
                        type={showPassword ? 'text' : 'password'}
                        id="login-password"
                        autoComplete="current-password"
                        placeholder=" "
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className='auth-input'
                        minLength={8}
                        required
                    />
                    <label htmlFor="login-password" className="auth-label">
                        Password<span className="required">*</span>
                    </label>
                    <button
                        type="button"
                        className="password-toggle"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword((prev) => !prev)}
                    >
                        {showPassword ? <FiEyeOff /> : <FiEye />}
                    </button>
                </div>

                {error && <p className="error-text">{error}</p>}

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

            <button type="submit" className="submit-btn" disabled={!isFormValid || loading}>
                {loading ? 'Logging in...' : 'Log In'}
            </button>
        </form>
    )
}

export default LoginForm

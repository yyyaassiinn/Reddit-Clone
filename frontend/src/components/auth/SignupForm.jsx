import '../../App.css'
import { Link, useNavigate } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'
import { useEffect, useState } from 'react'
import { FiSmartphone, FiEye, FiEyeOff } from 'react-icons/fi'
import { FaApple } from 'react-icons/fa'
import { LuArrowLeft, LuX } from 'react-icons/lu'
import { useAuth } from '../../context/AuthContext'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8888';

const ADJECTIVES = ['Strong', 'Clever', 'Brave', 'Swift', 'Calm', 'Bold', 'Bright', 'Sharp'];
const NOUNS = ['Baseball', 'Falcon', 'River', 'Summit', 'Cedar', 'Comet', 'Anchor', 'Beacon'];

function generateRandomUsername() {
    const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
    const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
    const num = Math.floor(1000 + Math.random() * 9000);
    return `${adj}-${noun}-${num}`.slice(0, 20);
}

function SignupForm({ isCloseable = false, onClose, onSwitch, onPhone }) {
    const navigate = useNavigate();
    const { loginSession } = useAuth();
    const [step, setStep] = useState(1); // 1: email, 2: verification, 3: username & password
    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [verificationToken, setVerificationToken] = useState('');
    const [googleSignupToken, setGoogleSignupToken] = useState('');
    const [username, setUsername] = useState(() => generateRandomUsername());
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [resendSeconds, setResendSeconds] = useState(30);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isEmailValid = emailRegex.test(email.trim());
    const isCodeValid = /^\d{6}$/.test(code.trim());
    const isUsernameValid = username.trim().length >= 3 && username.trim().length <= 20;
    const isCredentialsValid = googleSignupToken
        ? isUsernameValid
        : isUsernameValid && password.length >= 8;

    useEffect(() => {
        if (step !== 2 || resendSeconds <= 0) return;
        const timer = setTimeout(() => setResendSeconds((s) => s - 1), 1000);
        return () => clearTimeout(timer);
    }, [step, resendSeconds]);

    async function sendVerificationCode() {
        setError('');
        setLoading(true);
        try {
            const res = await fetch(`${API_BASE_URL}/api/auth/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email.trim() }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error || 'Unable to send verification code.');
                return false;
            }
            setResendSeconds(30);
            return true;
        } catch {
            setError('Network error. Please try again.');
            return false;
        } finally {
            setLoading(false);
        }
    }

    async function handleEmailSubmit(event) {
        event.preventDefault();
        if (!isEmailValid || loading) return;
        const ok = await sendVerificationCode();
        if (ok) setStep(2);
    }

    async function handleVerifySubmit(event) {
        event.preventDefault();
        if (!isCodeValid || loading) return;

        setError('');
        setLoading(true);
        try {
            const res = await fetch(`${API_BASE_URL}/api/auth/signup/verify`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: email.trim(),
                    code: code.trim(),
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error || 'Invalid or expired verification code.');
                return;
            }
            setVerificationToken(data.verificationToken);
            setStep(3);
        } catch {
            setError('Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    }

    async function handleCompleteSubmit(event) {
        event.preventDefault();
        if (!isCredentialsValid || loading) return;

        setError('');
        setLoading(true);
        try {
            const isGoogle = Boolean(googleSignupToken);
            const endpoint = isGoogle
                ? `${API_BASE_URL}/api/auth/google/complete`
                : `${API_BASE_URL}/api/auth/signup/complete`;
            const payload = isGoogle
                ? { googleSignupToken, username: username.trim() }
                : { verificationToken, username: username.trim(), password };

            const res = await fetch(endpoint, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error || 'Unable to complete signup.');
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
                setError(data.error || 'Unable to sign up with Google.');
                return;
            }
            if (data.needsUsername && data.googleSignupToken) {
                setGoogleSignupToken(data.googleSignupToken);
                setUsername(data.suggestedUsername || generateRandomUsername());
                setStep(3);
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

    const formattedTimer = `0:${String(resendSeconds).padStart(2, '0')}`;

    const handleFormSubmit =
        step === 1
            ? handleEmailSubmit
            : step === 2
              ? handleVerifySubmit
              : handleCompleteSubmit;

    return (
        <form className="auth-card" onSubmit={handleFormSubmit}>
            {step > 1 && (
                <button
                    type="button"
                    className="back-btn"
                    aria-label="Go back"
                    onClick={() => {
                        setError('');
                        if (step === 3 && googleSignupToken) {
                            setGoogleSignupToken('');
                            setStep(1);
                        } else {
                            setStep(step - 1);
                        }
                    }}
                >
                    <LuArrowLeft size={18} />
                </button>
            )}
            {isCloseable && (
                <button type="button" className="close-btn" onClick={onClose} aria-label="Close">
                    <LuX size={20} />
                </button>
            )}

            {step === 1 && (
                <>
                    <div className="card-top">
                        <h1>Sign Up</h1>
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
                                width="370"
                            />
                        </div>
                        <button type="button" className="oauth-btn">
                            <FaApple className="oauth-icon" />
                            Continue with Apple
                        </button>

                        <div className="divider"><span>OR</span></div>

                        <div className="input-group">
                            <input
                                key="signup-email"
                                type="email"
                                id="email"
                                autoComplete="email"
                                placeholder=" "
                                className='auth-input'
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                            <label htmlFor="email" className="auth-label">Email<span className="required">*</span></label>
                        </div>

                        {error && <p className="error-text">{error}</p>}

                        <p className="switch-text">
                            Already a redditor?{" "}
                            {onSwitch ? (
                                <button type="button" className="switch-link" onClick={onSwitch}>Log In</button>
                            ) : (
                                <Link to="/login">Log In</Link>
                            )}
                        </p>
                    </div>

                    <button type="submit" className="submit-btn" disabled={!isEmailValid || loading}>
                        {loading ? 'Sending code...' : 'Continue'}
                    </button>
                </>
            )}

            {step === 2 && (
                <>
                    <div className="card-top">
                        <h1>Verify your email</h1>
                        <p className="subtitle">
                            Enter the 6-digit code we sent to {email.trim()}
                        </p>

                        <div className="input-group">
                            <input
                                key="signup-otp"
                                type="text"
                                id="otp-code"
                                autoComplete="one-time-code"
                                inputMode="numeric"
                                maxLength={6}
                                placeholder=" "
                                className='auth-input'
                                value={code}
                                onChange={(e) => setCode(e.target.value)}
                                required
                            />
                            <label htmlFor="otp-code" className="auth-label">Verification code</label>
                        </div>

                        {error && <p className="error-text">{error}</p>}
                    </div>

                    <div className="card-bottom">
                        <div className="resend-box">
                            <p>Didn't get an email?</p>
                            <p>
                                Check your spam folder or{' '}
                                <button
                                    type="button"
                                    className="resend-btn"
                                    disabled={resendSeconds > 0 || loading}
                                    onClick={sendVerificationCode}
                                >
                                    {resendSeconds > 0 ? `Resend in ${formattedTimer}` : 'Resend'}
                                </button>
                            </p>
                        </div>
                        <button type="submit" className="submit-btn" disabled={!isCodeValid || loading}>
                            {loading ? 'Verifying...' : 'Continue'}
                        </button>
                    </div>
                </>
            )}

            {step === 3 && (
                <>
                    <div className="card-top">
                        <h1>{googleSignupToken ? 'Create your username' : 'Create your username and password'}</h1>
                        <p className="subtitle">
                            Reddit is anonymous, so your username is what you'll go by here. Choose wisely—because once you get a name, you can't change it.
                        </p>

                        <div className="input-group">
                            <input
                                key="signup-username"
                                type="text"
                                id="username"
                                autoComplete="username"
                                placeholder=" "
                                className='auth-input auth-input-with-icon'
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                minLength={3}
                                maxLength={20}
                                required
                            />
                            <label htmlFor="username" className="auth-label">Username<span className="required">*</span></label>
                            <button
                                type="button"
                                className="input-icon-btn"
                                aria-label="Generate random username"
                                onClick={() => setUsername(generateRandomUsername())}
                            >
                                ↻
                            </button>
                        </div>

                        {!googleSignupToken && (
                            <div className="input-group input-group--password">
                                <input
                                    key="signup-password"
                                    type={showPassword ? 'text' : 'password'}
                                    id="password"
                                    autoComplete="new-password"
                                    placeholder=" "
                                    className='auth-input'
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    minLength={8}
                                    required
                                />
                                <label htmlFor="password" className="auth-label">Password<span className="required">*</span></label>
                                <button
                                    type="button"
                                    className="password-toggle"
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    onClick={() => setShowPassword((prev) => !prev)}
                                >
                                    {showPassword ? <FiEyeOff /> : <FiEye />}
                                </button>
                            </div>
                        )}

                        {error && <p className="error-text">{error}</p>}
                    </div>

                    <button type="submit" className="submit-btn" disabled={!isCredentialsValid || loading}>
                        {loading ? 'Creating account...' : 'Continue'}
                    </button>
                </>
            )}
        </form>
    )
}

export default SignupForm
import '../../App.css'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LuArrowLeft, LuX } from 'react-icons/lu'
import { useAuth } from '../../context/AuthContext'
import {
    getFirebaseAuth,
    RecaptchaVerifier,
    signInWithPhoneNumber,
} from '../../config/firebase'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8888';

const COUNTRY_CODES = [
    { iso: 'EG', dial: '+20' },
    { iso: 'US', dial: '+1' },
    { iso: 'GB', dial: '+44' },
    { iso: 'SA', dial: '+966' },
    { iso: 'AE', dial: '+971' },
    { iso: 'DE', dial: '+49' },
    { iso: 'FR', dial: '+33' },
];

function PhoneAuthForm({ isCloseable = false, onClose, onBack }) {
    const navigate = useNavigate();
    const { loginSession } = useAuth();
    const [step, setStep] = useState(1); // 1: enter phone, 2: enter SMS code
    const [countryDial, setCountryDial] = useState('+20');
    const [phoneInput, setPhoneInput] = useState('');
    const [code, setCode] = useState('');
    const [resendSeconds, setResendSeconds] = useState(30);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const confirmationRef = useRef(null);
    const recaptchaVerifierRef = useRef(null);
    const recaptchaContainerRef = useRef(null);

    const selectedCountry =
        COUNTRY_CODES.find((c) => c.dial === countryDial) || COUNTRY_CODES[0];

    const digitsOnly = phoneInput.replace(/\D/g, '');
    const normalizedLocal = digitsOnly.replace(/^0+/, '');
    const e164Phone = `${countryDial}${normalizedLocal}`;
    const isPhoneValid = normalizedLocal.length >= 7 && normalizedLocal.length <= 14;
    const isCodeValid = /^\d{6}$/.test(code.trim());

    useEffect(() => {
        if (step !== 2 || resendSeconds <= 0) return;
        const timer = setTimeout(() => setResendSeconds((s) => s - 1), 1000);
        return () => clearTimeout(timer);
    }, [step, resendSeconds]);

    function resetRecaptcha() {
        if (recaptchaVerifierRef.current) {
            try {
                recaptchaVerifierRef.current.clear();
            } catch {
                // ignore cleanup errors
            }
            recaptchaVerifierRef.current = null;
        }
        if (recaptchaContainerRef.current) {
            recaptchaContainerRef.current.innerHTML = '';
        }
    }

    useEffect(() => {
        return () => resetRecaptcha();
    }, []);

    function createFreshRecaptcha(auth) {
        resetRecaptcha();
        const host = recaptchaContainerRef.current;
        const mountNode = document.createElement('div');
        if (host) {
            host.appendChild(mountNode);
        }
        recaptchaVerifierRef.current = new RecaptchaVerifier(
            auth,
            mountNode,
            { size: 'invisible' }
        );
        return recaptchaVerifierRef.current;
    }

    async function sendSmsCode() {
        setError('');
        setLoading(true);
        try {
            const auth = getFirebaseAuth();
            const verifier = createFreshRecaptcha(auth);
            const confirmation = await signInWithPhoneNumber(auth, e164Phone, verifier);
            confirmationRef.current = confirmation;
            setResendSeconds(30);
            return true;
        } catch (err) {
            resetRecaptcha();
            setError(err?.message || 'Unable to send SMS verification code.');
            return false;
        } finally {
            setLoading(false);
        }
    }

    async function handleSendPhone(event) {
        event.preventDefault();
        if (!isPhoneValid || loading) return;
        const ok = await sendSmsCode();
        if (ok) setStep(2);
    }

    async function handleVerifyCode(event) {
        event.preventDefault();
        if (!isCodeValid || loading || !confirmationRef.current) return;

        setError('');
        setLoading(true);
        try {
            const credential = await confirmationRef.current.confirm(code.trim());
            const idToken = await credential.user.getIdToken();

            const res = await fetch(`${API_BASE_URL}/api/auth/phone`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ idToken }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error || 'Unable to sign in with phone number.');
                return;
            }

            loginSession(data.accessToken, data.user);
            onClose?.();
            if (!onClose) {
                navigate('/');
            }
        } catch {
            setError('Invalid or expired verification code.');
        } finally {
            setLoading(false);
        }
    }

    const formattedTimer = `0:${String(resendSeconds).padStart(2, '0')}`;

    return (
        <form
            className="auth-card"
            onSubmit={step === 1 ? handleSendPhone : handleVerifyCode}
        >
            <button
                type="button"
                className="back-btn"
                aria-label="Go back"
                onClick={() => {
                    setError('');
                    if (step === 2) {
                        setStep(1);
                    } else if (onBack) {
                        onBack();
                    } else {
                        navigate(-1);
                    }
                }}
            >
                <LuArrowLeft size={18} />
            </button>
            {isCloseable && (
                <button type="button" className="close-btn" onClick={onClose} aria-label="Close">
                    <LuX size={20} />
                </button>
            )}

            <div ref={recaptchaContainerRef} />

            {step === 1 ? (
                <>
                    <div className="card-top">
                        <h1 className="phone-title">
                            Sign up or log in with your phone number
                        </h1>

                        <div className="phone-input-row">
                            <div className="country-code-pill">
                                <span className="country-code-display">
                                    <span className="country-iso">{selectedCountry.iso}</span>{' '}
                                    {selectedCountry.dial}
                                </span>
                                <span className="country-chevron">⌄</span>
                                <select
                                    aria-label="Country code"
                                    className="country-code-select"
                                    value={countryDial}
                                    onChange={(e) => setCountryDial(e.target.value)}
                                >
                                    {COUNTRY_CODES.map((c) => (
                                        <option key={c.dial} value={c.dial}>
                                            {c.iso} {c.dial}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="input-group phone-number-group">
                                <input
                                    key="phone-number-input"
                                    type="tel"
                                    id="phone-number"
                                    inputMode="tel"
                                    autoComplete="tel-national"
                                    placeholder=" "
                                    className="auth-input"
                                    value={phoneInput}
                                    onChange={(e) => setPhoneInput(e.target.value)}
                                    required
                                />
                                <label htmlFor="phone-number" className="auth-label">
                                    Phone number
                                </label>
                            </div>
                        </div>

                        <p className="phone-disclaimer">
                            Reddit will use your phone number for account verification and to
                            personalize your ads and experience. SMS fees may apply.{' '}
                            <a
                                href="https://www.reddit.com/policies/privacy-policy"
                                target="_blank"
                                rel="noreferrer"
                                className="phone-learn-more"
                            >
                                Learn more
                            </a>
                            .
                        </p>

                        {error && <p className="error-text phone-error">{error}</p>}
                    </div>

                    <button
                        type="submit"
                        className="submit-btn"
                        disabled={!isPhoneValid || loading}
                    >
                        {loading ? 'Sending code...' : 'Continue'}
                    </button>
                </>
            ) : (
                <>
                    <div className="card-top">
                        <h1>Verify your phone number</h1>
                        <p className="subtitle">
                            Enter the 6-digit code we sent to {e164Phone}
                        </p>

                        <div className="input-group">
                            <input
                                key="phone-otp-input"
                                type="text"
                                id="phone-otp-code"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                maxLength={6}
                                placeholder=" "
                                className="auth-input"
                                value={code}
                                onChange={(e) => setCode(e.target.value)}
                                required
                            />
                            <label htmlFor="phone-otp-code" className="auth-label">
                                Verification code
                            </label>
                        </div>

                        {error && <p className="error-text phone-error">{error}</p>}
                    </div>

                    <div className="card-bottom">
                        <div className="resend-box">
                            <p>Didn&apos;t get an SMS?</p>
                            <p>
                                <button
                                    type="button"
                                    className="resend-btn"
                                    disabled={resendSeconds > 0 || loading}
                                    onClick={sendSmsCode}
                                >
                                    {resendSeconds > 0
                                        ? `Resend in ${formattedTimer}`
                                        : 'Resend'}
                                </button>
                            </p>
                        </div>
                        <button
                            type="submit"
                            className="submit-btn"
                            disabled={!isCodeValid || loading}
                        >
                            {loading ? 'Verifying...' : 'Continue'}
                        </button>
                    </div>
                </>
            )}
        </form>
    );
}

export default PhoneAuthForm;

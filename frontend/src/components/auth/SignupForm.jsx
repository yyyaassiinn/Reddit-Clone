import '../../App.css'
import { Link } from 'react-router-dom'
import { useState } from 'react'
import { FiSmartphone } from 'react-icons/fi'
import { FcGoogle } from 'react-icons/fc'
import { FaApple } from 'react-icons/fa'
import { LuX } from 'react-icons/lu'

function SignupForm({ isCloseable = false, onClose, onSwitch }) {
    const [email, setEmail] = useState('');
    const [step, setStep] = useState(1); // 1 email, 2 verification
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isEmailValid = emailRegex.test(email.trim());
    function handleSubmit(event) {
        event.preventDefault();
        console.log('Email submitted:', email);
    }
    return (
        <>
            <form className="auth-card" onSubmit={handleSubmit}>
                {step === 1 && (
                    <>
                        {isCloseable && (
                            <button type="button" className="close-btn" onClick={onClose} aria-label="Close">
                                <LuX size={20} />
                            </button>
                        )}
                        <div className="card-top">
                            <h1>Sign Up</h1>
                            <p className="subtitle">
                                By continuing, you agree to our <a href='https://redditinc.com/policies/user-agreement' target='blank'>User Agreement</a> and acknowledge that you understand the <a href='https://www.reddit.com/policies/privacy-policy' target='blank'>Privacy Policy</a>.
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

                            <div className="divider"><span>OR</span></div>
                            <div className="input-group">
                                <input
                                    type="email"
                                    id="email"
                                    placeholder=" "
                                    className='auth-input'
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                                <label htmlFor="email" className="auth-label">Email <span className="required">*</span></label>
                            </div>

                            <p className="switch-text">
                                Already a redditor?{" "}
                                {onSwitch ? (
                                    <button type="button" className="switch-link" onClick={onSwitch}>Log In</button>
                                ) : (
                                    <Link to="/login">Log In</Link>
                                )}
                            </p>
                        </div>

                        <button type="submit" className="submit-btn" disabled={!isEmailValid}>
                            Continue
                        </button>
                    </>
                )}
            </form>
        </>
    )
}

export default SignupForm
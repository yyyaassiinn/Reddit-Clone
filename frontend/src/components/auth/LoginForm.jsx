import '../../App.css'
import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'

function LoginForm({ isCloseable = false }) {
    const navigate = useNavigate();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isUsrAndPwValid = username.trim() !== '' && password.length >= 8 && /\d/.test(password);
    const handleSubmit = (event) => {
        event.preventDefault();
        { emailRegex.test(username.trim()) ? console.log('Email submitted:', username) : console.log('Username submitted:', username) }
        console.log('Password submitted:', password);
    }
    return (
        <>
            <form className="auth-card" onSubmit={handleSubmit}>
                {isCloseable && (
                    <button className="close-btn">
                        <svg
                            width="18"
                            height="18"
                            viewBox="0 0 20 20"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <path
                                d="M15 5L5 15M5 5L15 15"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                            />
                        </svg>
                    </button>
                )}
                <div className="card-top">
                    <h1>Log In</h1>
                    <p className="subtitle">
                        By continuing, you agree to our <a href='https://redditinc.com/policies/user-agreement' target='blank'>User Agreement</a> and acknowledge that you understand <a href='https://www.reddit.com/policies/privacy-policy' target='blank'>Privacy Policy</a>.
                    </p>

                    <button type="button" className="oauth-btn" onClick={() => navigate('/phone')}>Continue with Phone Number</button>
                    <button type="button" className="oauth-btn">Continue with Google</button>
                    <button type="button" className="oauth-btn">Continue with Apple</button>
                    <button type="button" className="oauth-btn">Email me a one-time link</button>


                    <div className="divider"><span>OR</span></div>

                    <div className="input-group">
                        <input
                            type="email"
                            placeholder=" "
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className='auth-input'
                            required
                        />
                        <label htmlFor="email" className="auth-label">Email or Username<span className="required">*</span></label>
                    </div>
                    <div className="input-group">
                        <input
                            type="password"
                            placeholder=" "
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className='auth-input'
                            required
                        />
                        <label htmlFor="password" className="auth-label">Password<span className="required">*</span></label>
                    </div>

                    <p className="switch-text">
                        New to Reddit? <Link to="/signup">Sign Up</Link>
                    </p>
                </div>

                <button type="submit" className="submit-btn" disabled={!isUsrAndPwValid}>
                    Continue
                </button>
            </form>
        </>
    )
}

export default LoginForm
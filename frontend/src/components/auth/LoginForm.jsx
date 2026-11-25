import '../../App.css'
import { Link } from 'react-router-dom'

function LoginForm() {

    return (
        <>
            <form className="auth-card">
                <div className="card-top">
                    <h1>Log In</h1>
                    <p className="subtitle">
                        By continuing, you agree to our <a href='https://redditinc.com/policies/user-agreement' target='blank'>User Agreement</a> and acknowledge that you understand <a href='https://www.reddit.com/policies/privacy-policy' target='blank'>Privacy Policy</a>.
                    </p>

                    <button type="button" className="oauth-btn">Continue with Phone Number</button>
                    <button type="button" className="oauth-btn">Continue with Google</button>
                    <button type="button" className="oauth-btn">Continue with Apple</button>
                    <button type="button" className="oauth-btn">Email me a one-time link</button>


                    <div className="divider"><span>OR</span></div>

                    <input
                        type="email"
                        placeholder="Email or Username*"
                        className='auth-input'
                        required
                    />
                    <input
                        type="password"
                        placeholder="Password*"
                        className='auth-input'
                        required
                    />

                    <p className="switch-text">
                        New to Reddit? <Link to="/signup">Sign Up</Link>
                    </p>
                </div>

                <button type="submit" className="submit-btn">
                    Continue
                </button>
            </form>
        </>
    )
}

export default LoginForm

import '../../App.css'
import { Link } from 'react-router-dom'

function SignupForm() {

    return (
        <>
            <form className="auth-card">
                <div className="card-top">
                    <h1>Sign Up</h1>
                    <p className="subtitle">
                        By continuing, you agree to our <a href='https://redditinc.com/policies/user-agreement' target='blank'>User Agreement</a> and acknowledge that you understand <a href='https://www.reddit.com/policies/privacy-policy' target='blank'>Privacy Policy</a>.
                    </p>

                    <button type="button" className="oauth-btn">Continue with Google</button>
                    <button type="button" className="oauth-btn">Continue with Apple</button>

                    <div className="divider"><span>OR</span></div>

                    <input
                        type="email"
                        placeholder="Email*"
                        className='auth-input'
                        required
                    />

                    <p className="switch-text">
                        Already a redditor?  <Link to="/login">Login</Link>
                    </p>
                </div>

                <button type="submit" className="submit-btn">
                    Continue
                </button>
            </form>
        </>
    )
}

export default SignupForm

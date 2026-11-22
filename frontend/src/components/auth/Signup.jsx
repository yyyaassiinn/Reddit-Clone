import '../../App.css'

function Signup() {

  return (
    <>
      <title>
        Welcome to Reddit
      </title>
      <div className="auth-page">
        <header className="auth-header">
          <img className="logo-header" src="Reddit-symbol.png" />
          <img className="logo-text" src="Reddit-word.png" />
        </header>
        <main className="auth-center">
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
                required
              />

              <p className="switch-text">
                Already a redditor?
              </p>
            </div>

            <button type="submit" className="submit-btn">
              Continue
            </button>
          </form>
        </main>
      </div>
    </>
  )
}

export default Signup

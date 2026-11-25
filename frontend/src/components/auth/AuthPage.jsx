import '../../App.css'
import { Outlet } from 'react-router-dom'

function AuthPage() {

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
        <main className="auth-center reddit-bg">
          <Outlet />
        </main>
      </div>
    </>
  )
}

export default AuthPage

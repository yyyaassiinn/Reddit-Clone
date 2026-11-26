import { useState } from 'react'
import './App.css'
import './components/auth/AuthStyle.css'
import './components/CreateCommunity/CreateCommunityModal.css'
import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
import AuthPage from './components/auth/AuthPage'
import SignupForm from './components/auth/SignupForm'
import LoginForm from './components/auth/LoginForm'
import CreateCommunityModal from "./components/CreateCommunity/CreateCommunityModal";

function Home() {
  const [showCreateCommunity, setShowCreateCommunity] = useState(false);
  
    return (
        <div style={{ padding: 20 }}>
        <button onClick={() => setShowCreateCommunity(true)}>+ Create a community</button>

        {showCreateCommunity && (
          <CreateCommunityModal onClose={() => setShowCreateCommunity(false)} />
        )}
      </div>
  );
}
      
function App() {

  return (
    <Routes>
      {/* Auth layout route with nested children */}
      <Route element={<AuthPage />}>
        <Route path="/signup" element={<SignupForm />} />
        <Route path="/login" element={<LoginForm />} />
      </Route>
      {/* Redirect root '/' to '/signup' by default */}
      <Route path="/" element={<Home />} />
      <Route path="/r/:name" element={<h1 style={{ color: "white" }}>Community page</h1>} />
    </Routes>
  )
}

export default App
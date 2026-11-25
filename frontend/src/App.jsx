import { useState } from 'react'
import './App.css'
import { Routes, Route, Navigate } from 'react-router-dom'
import AuthPage from './components/auth/AuthPage'
import SignupForm from './components/auth/SignupForm'
import LoginForm from './components/auth/LoginForm'

function App() {

  return (
    <Routes>
      {/* Auth layout route with nested children */}
      <Route element={<AuthPage />}>
        <Route path="/signup" element={<SignupForm />} />
        <Route path="/login" element={<LoginForm />} />
      </Route>
      {/* Redirect root '/' to '/signup' by default */}
      <Route path="/" element={<Navigate to="/signup" />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/r/:name" element={<h1 style={{ color: "white" }}>Community page</h1>} />
      </Routes>
    </BrowserRouter>
  );
}

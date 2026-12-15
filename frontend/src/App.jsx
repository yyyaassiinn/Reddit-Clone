import './App.css'
import './components/auth/AuthStyle.css'
import './components/CreateCommunity/CreateCommunityModal.css'
import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
import AuthPage from './components/auth/AuthPage'
import SignupForm from './components/auth/SignupForm'
import LoginForm from './components/auth/LoginForm'
import Header from "./components/Header/Header";
import Sidebar from "./components/Sidebar/Sidebar";
import CreatePost from './components/create-post/CreatePost';
import ModQueuePage from "./pages/ModQueuePage";

// Temporary home page. Will be replaced by the real feed (teammate's work)
function Home() {
  return <div></div>;
}

// Layout: Header on top, Sidebar on the left, page content on the right
function MainLayout() {
  return (
    <>
      <Header />
      <div style={{ display: "flex" }}>
        <Sidebar />
        <main style={{ flex: 1 }}>
          <Outlet />
        </main>
      </div>
    </>
  );
}

function App() {

  return (
    <Routes>
      {/* Auth layout route with nested children (no header, no sidebar) */}
      <Route element={<AuthPage />}>
        <Route path="/signup" element={<SignupForm />} />
        <Route path="/login" element={<LoginForm />} />
      </Route>

      {/* Main layout: pages with header and sidebar */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/r/:name" element={<h1 style={{ color: "white" }}>Community page</h1>} />
        <Route path="/r/:name/modqueue" element={<ModQueuePage />} />
        <Route path="/submit" element={<CreatePost />} />
      </Route>
    </Routes>
  )
}

export default App

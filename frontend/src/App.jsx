import './App.css'
import './components/auth/AuthStyle.css'
import './components/CreateCommunity/CreateCommunityModal.css'
import { Routes, Route, Outlet } from 'react-router-dom'
import AuthPage from './components/auth/AuthPage'
import SignupForm from './components/auth/SignupForm'
import LoginForm from './components/auth/LoginForm'
import PhoneAuthForm from './components/auth/PhoneAuthForm'
import Header from "./components/Header/Header";
import Sidebar from "./components/Sidebar/Sidebar";
import CreatePost from "./components/create-post/CreatePost";
import ProfileView from "./components/profile/ProfileView";
import CommunityPage from "./pages/CommunityPage";
import PostPage from "./pages/PostPage";
import ModQueuePage from "./pages/ModQueuePage";
import FeedPage from "./pages/FeedPage";
import Upword from "./components/games/Upword";
import MatchUp from "./components/games/MatchUp.jsx";

// Layout: Header on top, Sidebar on the left, page content on the right
function MainLayout() {
  return (
    <>
      <Header />
      <div style={{ display: "flex" }}>
        <Sidebar />
        <main style={{ flex: 1, minWidth: 0 }}>
          <Outlet />
        </main>
      </div>
    </>
  );
}

function App() {
  const profileView = <ProfileView />;

  return (
    <Routes>
      {/* Full-page login/signup (no header, no sidebar) */}
      <Route element={<AuthPage />}>
        <Route path="/signup" element={<SignupForm />} />
        <Route path="/login" element={<LoginForm />} />
        <Route path="/phone" element={<PhoneAuthForm />} />
      </Route>

      {/* Pages with header and sidebar */}
      <Route element={<MainLayout />}>
        <Route path="/user/:username" element={profileView} />
        <Route path="/profile" element={profileView} />
        <Route path="/settings/:tab?" element={<ProfileView key="settings" settings />} />
        <Route path="/submit" element={<CreatePost />} />
        <Route path="/post/:id" element={<PostPage />} />
        <Route path="/r/:name" element={<CommunityPage />} />
        <Route path="/r/:name/modqueue" element={<ModQueuePage />} />
        <Route path="/" element={<FeedPage />} />
        <Route path="/games/upword" element={<Upword />} />
        <Route path="/games/matchup" element={<MatchUp />} />
      </Route>
    </Routes>
  )
}

export default App

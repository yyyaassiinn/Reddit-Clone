import './App.css'
import './components/auth/AuthStyle.css'
import './components/CreateCommunity/CreateCommunityModal.css'
import { Routes, Route, Outlet } from 'react-router-dom'
import AuthPage from './components/auth/AuthPage'
import SignupForm from './components/auth/SignupForm'
import LoginForm from './components/auth/LoginForm'
import PhoneAuthForm from './components/auth/PhoneAuthForm'
import CreateCommunityModal from "./components/CreateCommunity/CreateCommunityModal";
import FeedPage from "./pages/FeedPage";
import Header from "./components/Header/Header";
import Sidebar from "./components/Sidebar/Sidebar";
import CreatePost from "./components/create-post/CreatePost";
import ProfileView from "./components/profile/ProfileView";
import { profileMock } from "./components/profile/profileMock";
import CommunityPage from "./pages/CommunityPage";
import CommunityFeed from "./components/Community/CommunityFeed";
import { posts } from "./mock/posts";
import ModQueuePage from "./pages/ModQueuePage";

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
        <Route path="/" element={<CommunityFeed posts={posts} />} />
        <Route path="/profile" element={<ProfileView profile={profileMock} />} />
        <Route path="/submit" element={<CreatePost />} />
        <Route path="/r/:name" element={<CommunityPage />} />
        <Route path="/r/:name/modqueue" element={<ModQueuePage />} />
      </Route>
    </Routes>
  )
}

export default App
import { useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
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

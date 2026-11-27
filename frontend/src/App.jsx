import CommunityPosts from './components/moderation/CommunityPosts'
import { MOD_COMMUNITY, MOCK_POSTS } from './mock/mockData'


// TODO: when routing is added, show this page at /submit
function App() {
 return <CommunityPosts community={MOD_COMMUNITY} posts={MOCK_POSTS} />
}

export default App
 
import CommunityPosts from './components/moderation/CommunityPosts'
import { OTHER_COMMUNITY, MOCK_POSTS } from './mock/mockData'


// TODO: when routing is added, show this page at /submit
function App() {
 return <CommunityPosts community={OTHER_COMMUNITY} posts={MOCK_POSTS} />
}

export default App
 
import CreatePost from './components/post/CreatePost'

function App() {
  return <CreatePost onCreated={(post) => console.log('Created:', post)} />
}

export default App
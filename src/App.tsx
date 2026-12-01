import './App.css';
import { Routes, Route } from 'react-router-dom';
import Layout from './Layout';
////////// Pages //////////
import Home from './pages/home/Home';
import Sources from './pages/sources/Sources';
import Stories from './pages/stories/Stories';
import Explore from './pages/explore/Explore';

function App() {
  return (
    <Layout>
      <Routes>
        <Route index element={<Home />} />
        <Route path='sources' element={<Sources />} />
        <Route path='stories' element={<Stories />} />
        <Route path='explore' element={<Explore />} />
      </Routes>
    </Layout>
  );
}

export default App;

import './App.css';
import { Routes, Route } from 'react-router-dom';
import Layout from './Layout';
////////// Pages //////////
import Home from './pages/home/Home';
import Sources from './pages/sources/Sources';
import Stories from './pages/stories/Stories';
import Explore from './pages/explore/Explore';
import RoadAccidents from './pages/explore/RoadAccidents';
import Crimes from './pages/explore/Crimes';
import Divorces from './pages/explore/Divorces';
import Map from './pages/map/Map';

function App() {
  return (
    <Layout>
      <Routes>
        <Route index element={<Home />} />
        <Route path='sources' element={<Sources />} />
        <Route path='stories' element={<Stories />} />
        <Route path='map' element={<Map />} />
        <Route path='explore' element={<Explore />}>
          <Route path='road-accidents' element={<RoadAccidents />} />
          <Route path='crimes' element={<Crimes />} />
          <Route path='divorces' element={<Divorces />} />
        </Route>
      </Routes>
    </Layout>
  );
}

export default App;

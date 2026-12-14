import "./App.css";
import { Routes, Route } from "react-router-dom";
import Layout from "./Layout";
////////// Pages //////////
import Home from "./pages/home/Home";
import Sources from "./pages/sources/Sources";
import Stories from "./pages/stories/Stories";
import Explore from "./pages/explore/Explore";
import RoadAccidents from "./pages/explore/RoadAccidents";
import Crimes from "./pages/explore/Crimes";

function App() {
  return (
    <Layout>
      <Routes>
        <Route index element={<Home />} />
        <Route path="sources" element={<Sources />} />
        <Route path="stories" element={<Stories />} />
        <Route path="explore" element={<Explore />}>
          <Route path="road-accidents" element={<RoadAccidents />} />
          <Route path="crimes" element={<Crimes />} />
        </Route>
      </Routes>
    </Layout>
  );
}

export default App;

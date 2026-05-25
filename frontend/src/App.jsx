import { Route, Routes } from "react-router-dom";
import Nav from "./components/Nav.jsx";
import Home from "./pages/Home.jsx";
import Bridge from "./pages/Bridge.jsx";
import Explorer from "./pages/Explorer.jsx";
import FraudMonitor from "./pages/FraudMonitor.jsx";

export default function App() {
  return (
    <div className="min-h-screen bg-panel text-ink">
      <Nav />
      <main className="mx-auto max-w-7xl px-4 py-6">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/bridge" element={<Bridge />} />
          <Route path="/explorer" element={<Explorer />} />
          <Route path="/fraud" element={<FraudMonitor />} />
        </Routes>
      </main>
    </div>
  );
}

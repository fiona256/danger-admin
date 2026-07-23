import { HashRouter, Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import Dangers from "./pages/Dangers";
import Users from "./pages/users";
import Login from "./pages/Login";
import IoTDevices from "./pages/IoTDevices";

function App() {
  return (
    <HashRouter>
      <Routes>

        {/* LOGIN FIRST */}
        <Route path="/" element={<Login />} />

        {/* OTHER PAGES */}
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/dangers" element={<Dangers />} />
        <Route path="/iot-devices" element={<IoTDevices />} />
        <Route path="/users" element={<Users />} />

      </Routes>
    </HashRouter>
  );
}

export default App;
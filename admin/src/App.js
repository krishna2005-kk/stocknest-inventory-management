import React, { useEffect } from "react";
import { BrowserRouter as Router, Route, Routes, useLocation, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Login from "./components/Login";
import Signup from "./components/Signup";
import Dashboard from "./components/Dashboard";
import Customers from "./components/Customers";
import Settings from "./components/Settings"; // Import the Settings component
import AuditLogs from "./components/AuditLogs";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import "./styles/App.css";

// Layout Component for Sidebar, Navbar, and Main Content
const Layout = ({ children }) => {
  return (
    <div className="app">
      <Sidebar />
      <div className="main-content">
        <Navbar />
        {children}
      </div>
    </div>
  );
};

// Component to update tab title based on the current route
const hasAdminSession = () => {
  try {
    const token = localStorage.getItem("token");
    if (!token) return false;

    const encodedPayload = token.split(".")[1];
    if (!encodedPayload) return false;

    const payload = JSON.parse(
      window.atob(encodedPayload.replace(/-/g, "+").replace(/_/g, "/"))
    );
    return payload.role === "admin" && payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
};

const RequireAdmin = ({ children }) => {
  return hasAdminSession() ? children : <Navigate to="/login" replace />;
};

// Update the browser tab title for the current page.
const TabTitleUpdater = () => {
  const location = useLocation();

  useEffect(() => {
    // Set the tab title based on the current route
    switch (location.pathname) {
      case "/dashboard":
        document.title = "Dashboard | Admin Panel";
        break;
      case "/customers":
        document.title = "Customers | Admin Panel";
        break;
      case "/settings":
        document.title = "Settings | Admin Panel";
        break;
      case "/audit-logs":
        document.title = "Activity Logs | Admin Panel";
        break;
      case "/login":
        document.title = "Login | Admin Panel";
        break;
      case "/signup":
        document.title = "Create Admin | Admin Panel";
        break;
      default:
        document.title = "Admin Panel";
        break;
    }
  }, [location.pathname]); // Update title whenever the path changes

  return null; // This component doesn't render anything
};

function App() {
  return (
    <Router>
      {/* Toast Container for Notifications */}
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        className="toast-container"
        toastClassName="toast"
        bodyClassName="toast-body"
        progressClassName="toast-progress"
        closeButton={({ closeToast }) => (
          <button onClick={closeToast} className="toast-close-button">
            &times;
          </button>
        )}
      />

      {/* Tab Title Updater */}
      <TabTitleUpdater />

      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<RequireAdmin><Signup /></RequireAdmin>} />

        {/* Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <RequireAdmin>
              <Layout>
                <Dashboard />
              </Layout>
            </RequireAdmin>
          }
        />
        <Route
          path="/customers"
          element={
            <RequireAdmin>
              <Layout>
                <Customers />
              </Layout>
            </RequireAdmin>
          }
        />
        <Route
          path="/settings"
          element={
            <RequireAdmin>
              <Layout>
                <Settings />
              </Layout>
            </RequireAdmin>
          }
        />
        <Route
          path="/audit-logs"
          element={
            <RequireAdmin>
              <Layout>
                <AuditLogs />
              </Layout>
            </RequireAdmin>
          }
        />

        {/* Default Route */}
        <Route path="/" element={<Login />} />
      </Routes>
    </Router>
  );
}

export default App;

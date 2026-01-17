import React, { useState, useEffect } from "react";
import { FaBars, FaUserShield, FaKey, FaChartPie, FaHome } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import Overview from "./Overview";
import RolePage from "./RolePage";
import PermissionPage from "./PermissionPage";
import "./DashBoard.css";
import { fetchAuthSession } from "@aws-amplify/auth";

const Dashboard = () => {
  const [activePage, setActivePage] = useState("overview");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const checkAdmin = async () => {
      try {
        setLoadingAuth(true);
        const session = await fetchAuthSession();
        const token = session?.tokens?.accessToken?.toString();
        if (!token) {
          setIsAdmin(false);
          return;
        }

        const res = await fetch(`https://localhost:7147/api/user/GetCurrentUser`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (!res.ok) {
          setIsAdmin(false);
          return;
        }

        const data = await res.json();
        const roles = data.roles || [];
        const permissions = data.permissions || [];
        setIsAdmin(roles.includes("Admin") || permissions.includes("ManageDashboard"));
      } catch (err) {
        console.error("Auth check error:", err);
        setIsAdmin(false);
      } finally {
        setLoadingAuth(false);
      }
    };

    checkAdmin();
  }, []);

  const renderContent = () => {
    if (loadingAuth) return <div className="admin-loading">Loading...</div>;

    if (!isAdmin) {
      return (
        <div style={{ padding: 20 }}>
          <h2>Quyền truy cập</h2>
          <p>Bạn không có quyền truy cập trang quản trị. Vui lòng đăng nhập tài khoản Admin.</p>
        </div>
      );
    }

    switch (activePage) {
      case "overview":
        return <Overview/>;
      case "roles":
        return <RolePage/>;
      case "permissions":
        return <PermissionPage/>;
      default:
        return <Overview/>;
    }
  };

  return (
    <div className="admin-dashboard">
      {/* Sidebar */}
      <aside className={`admin-sidebar ${isSidebarOpen ? "open" : "collapsed"}`}>
        <div className="admin-sidebar-header">
          <button
            className="admin-toggle-btn"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            aria-label="Toggle sidebar"
          >
            <FaBars />
          </button>
          {isSidebarOpen && <h2>Admin</h2>}
        </div>

        <nav className="admin-nav">
          <button
            className={`admin-nav-btn ${activePage === "overview" ? "active" : ""}`}
            onClick={() => setActivePage("overview")}
          >
            <FaChartPie />
            {isSidebarOpen && <span>Tổng quan</span>}
          </button>

          <button
            className={`admin-nav-btn ${activePage === "roles" ? "active" : ""}`}
            onClick={() => setActivePage("roles")}
          >
            <FaUserShield />
            {isSidebarOpen && <span>Roles</span>}
          </button>

          <button
            className={`admin-nav-btn ${activePage === "permissions" ? "active" : ""}`}
            onClick={() => setActivePage("permissions")}
          >
            <FaKey />
            {isSidebarOpen && <span>Permissions</span>}
          </button>
          <div style={{ flex: 1 }} />
          <button className="admin-nav-btn admin-back" onClick={() => navigate("/")}>
            <FaHome />
            {isSidebarOpen && <span>Quay lại trang chính</span>}
          </button>
        </nav>
      </aside>

      {/* Main content */}
      <main className="admin-content">{renderContent()}</main>
    </div>
  );
};

export default Dashboard;

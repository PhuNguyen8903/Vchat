import React, { useEffect, useState } from "react";
import { fetchAuthSession } from "@aws-amplify/auth";


const Overview = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalRoles: 0,
    totalPermissions: 0,
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const session = await fetchAuthSession();
        const token = session?.tokens?.accessToken?.toString();

        if (!token) return;
        const [userRes, roleRes, permRes] = await Promise.all([
          fetch(`https://localhost:7147/api/user/Countuser`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`https://localhost:7147/api/role/Countrole`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`https://localhost:7147/api/permissions/Countpermission`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        const totalUsers = await userRes.json();
        const totalRoles = await roleRes.json();
        const totalPermissions = await permRes.json();

        setStats({ totalUsers, totalRoles, totalPermissions });
      } catch (err) {
        console.error("Lỗi fetch overview:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) return <div className="overview-loading">Đang tải...</div>;

  return (
    <div className="overview-container">
      <h2 className="overview-title">Tổng quan hệ thống</h2>

      <div className="overview-grid">
        <div className="overview-card card-users">
          <div className="card-icon">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <circle cx="9" cy="7" r="4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div className="card-content">
            <h3>Người dùng</h3>
            <p className="card-number">{stats.totalUsers}</p>
            <span className="card-label">Tổng số users</span>
          </div>
        </div>

        <div className="overview-card card-roles">
          <div className="card-icon">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <circle cx="9" cy="7" r="4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M12 15l-3-3 3-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div className="card-content">
            <h3>Roles</h3>
            <p className="card-number">{stats.totalRoles}</p>
            <span className="card-label">Vai trò hệ thống</span>
          </div>
        </div>

        <div className="overview-card card-permissions">
          <div className="card-icon">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div className="card-content">
            <h3>Permissions</h3>
            <p className="card-number">{stats.totalPermissions}</p>
            <span className="card-label">Quyền truy cập</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Overview;

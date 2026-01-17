import React, { useState, useEffect } from "react";
import { fetchAuthSession } from "@aws-amplify/auth";

const RolePage = () => {
  const [roles, setRoles] = useState([]);
  const [permissionsByRole, setPermissionsByRole] = useState({});
  const [allPermissions, setAllPermissions] = useState([]);
  const [newRole, setNewRole] = useState("");
  const [editRoleId, setEditRoleId] = useState(null);
  const [editRoleName, setEditRoleName] = useState("");
  const [openRoleId, setOpenRoleId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const getToken = async () => {
    const session = await fetchAuthSession();
    return session?.tokens?.accessToken?.toString();
  };

  // Helper function to normalize permission ID
  const getPermissionId = (perm) => {
    return perm?.permissionId ?? perm?.PermissionId ?? perm?.id;
  };

  // Helper function to normalize permission name
  const getPermissionName = (perm) => {
    return perm?.permissionname ?? perm?.Permissionname ?? perm?.name;
  };

  const fetchRoles = async () => {
    try {
      setLoading(true);
      const token = await getToken();
      const res = await fetch(`https://localhost:7147/api/role/getallrole`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setRoles(data?.filter((x) => x) || []);
      }
    } catch (err) {
      setError("Lỗi khi tải danh sách roles");
      console.error("Fetch roles error:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllPermissions = async () => {
    try {
      const token = await getToken();
      const res = await fetch(
        `https://localhost:7147/api/permissions/getallpermission`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.ok) {
        const data = await res.json();
        setAllPermissions(data?.filter((x) => x) || []);
      }
    } catch (err) {
      console.error("Fetch all permissions error:", err);
    }
  };

  const fetchPermissionsByRole = async (roleId) => {
    try {
      const token = await getToken();
      const res = await fetch(
        `https://localhost:7147/api/role/permissions/${roleId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.ok) {
        const data = await res.json();
        setPermissionsByRole((prev) => ({
          ...prev,
          [roleId]: data?.filter((x) => x) || [],
        }));
      }
    } catch (err) {
      console.error("Fetch permission by role error:", err);
    }
  };

  useEffect(() => {
    fetchRoles();
    fetchAllPermissions();
  }, []);

  const addRole = async () => {
    if (!newRole.trim()) {
      setError("Vui lòng nhập tên role");
      return;
    }

    try {
      const token = await getToken();
      const res = await fetch(`https://localhost:7147/api/role/createrole`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ rolename: newRole }),
      });

      if (res.ok) {
        const created = await res.json();
        setRoles((prev) => [...prev, created]);
        setNewRole("");
        setError("");
      }
    } catch (err) {
      setError("Lỗi khi tạo role");
      console.error("Create role error:", err);
    }
  };

  const deleteRole = async (roleId) => {
    if (!window.confirm("Bạn có chắc muốn xóa role này?")) return;

    try {
      const token = await getToken();
      const res = await fetch(
        `https://localhost:7147/api/role/deleterole/${roleId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.ok) {
        setRoles((prev) => prev.filter((r) => r.roleId !== roleId));
        setPermissionsByRole((prev) => {
          const updated = { ...prev };
          delete updated[roleId];
          return updated;
        });
      }
    } catch (err) {
      setError("Lỗi khi xóa role");
      console.error("Delete role error:", err);
    }
  };

  const startEdit = (role) => {
    setEditRoleId(role.roleId);
    setEditRoleName(role.rolename);
  };

  const cancelEdit = () => {
    setEditRoleId(null);
    setEditRoleName("");
  };

  const updateRole = async () => {
    if (!editRoleName.trim()) {
      setError("Vui lòng nhập tên role");
      return;
    }

    try {
      const token = await getToken();
      const res = await fetch(
        `https://localhost:7147/api/role/updaterole/${editRoleId}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ rolename: editRoleName }),
        }
      );

      if (res.ok) {
        setRoles((prev) =>
          prev.map((r) =>
            r.roleId === editRoleId ? { ...r, rolename: editRoleName } : r
          )
        );
        cancelEdit();
        setError("");
      }
    } catch (err) {
      setError("Lỗi khi cập nhật role");
      console.error("Update role error:", err);
    }
  };

  const addPermission = async (roleId, permissionId) => {
    if (!permissionId) return;

    try {
      const token = await getToken();
      const res = await fetch(
        `https://localhost:7147/api/role/addpermission?roleId=${roleId}&permissionId=${permissionId}`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.ok) {
        await fetchPermissionsByRole(roleId);
      }
    } catch (err) {
      setError("Lỗi khi thêm permission");
      console.error("Add permission error:", err);
    }
  };

  const removePermission = async (roleId, permissionId) => {
    if (!window.confirm("Bạn có chắc muốn xóa permission này khỏi role?")) return;

    try {
      const token = await getToken();
      const res = await fetch(
        `https://localhost:7147/api/role/removepermission?roleId=${roleId}&permissionId=${permissionId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.ok) {
        await fetchPermissionsByRole(roleId);
      }
    } catch (err) {
      setError("Lỗi khi xóa permission");
      console.error("Remove permission error:", err);
    }
  };

  const toggleExpand = (roleId) => {
    if (openRoleId === roleId) {
      setOpenRoleId(null);
      return;
    }

    setOpenRoleId(roleId);
    if (!permissionsByRole[roleId]) {
      fetchPermissionsByRole(roleId);
    }
  };

  return (
    <div className="crud-page">
      <h1 className="crud-page-title">Quản lý Role</h1>

      {error && (
        <div className="crud-error-alert">
          {error}
        </div>
      )}

      <div className="crud-form">
        <input
          type="text"
          placeholder="Nhập tên Role..."
          value={newRole}
          onChange={(e) => setNewRole(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && addRole()}
          className="crud-input"
        />
        <button onClick={addRole} className="crud-btn crud-btn-add">
          Thêm Role
        </button>
      </div>

      {loading ? (
        <div className="crud-loading">Đang tải...</div>
      ) : (
        <>
          <div className="crud-table-wrapper">
            <table className="crud-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tên Role</th>
                  <th>Permissions</th>
                  <th>Hành động</th>
                </tr>
              </thead>

              <tbody>
                {roles
                  ?.filter((r) => r)
                  .map((role) => {
                    const assigned = permissionsByRole[role.roleId] || [];
                    
                    // Get assigned permission IDs using helper function
                    const assignedIds = assigned.map(p => getPermissionId(p));
                    
                    // Filter available permissions - those NOT in assignedIds
                    const available = allPermissions.filter(
                      (p) => !assignedIds.includes(getPermissionId(p))
                    );

                    return (
                      <React.Fragment key={role.roleId}>
                        <tr>
                          <td>{role.roleId}</td>
                          <td>
                            {editRoleId === role.roleId ? (
                              <input
                                value={editRoleName}
                                onChange={(e) => setEditRoleName(e.target.value)}
                                className="crud-input crud-input-inline"
                              />
                            ) : (
                              <strong>{role.rolename}</strong>
                            )}
                          </td>

                          <td>
                            <button
                              onClick={() => toggleExpand(role.roleId)}
                              className={`crud-btn crud-btn-view ${
                                openRoleId === role.roleId ? "active" : ""
                              }`}
                            >
                              {openRoleId === role.roleId ? "Ẩn" : "Xem"}
                            </button>
                          </td>

                          <td>
                            <div className="crud-actions">
                              {editRoleId === role.roleId ? (
                                <>
                                  <button onClick={updateRole} className="crud-btn crud-btn-save">
                                    Lưu
                                  </button>
                                  <button onClick={cancelEdit} className="crud-btn crud-btn-cancel">
                                    Hủy
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button onClick={() => startEdit(role)} className="crud-btn crud-btn-edit">
                                    Sửa
                                  </button>
                                  <button
                                    onClick={() => deleteRole(role.roleId)}
                                    className="crud-btn crud-btn-delete"
                                  >
                                    Xóa
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>

                        {openRoleId === role.roleId && (
                          <tr className="crud-expand-row">
                            <td colSpan="4">
                              <div className="permission-management">
                                <div className="permission-column">
                                  <h4 className="permission-title">
                                    Permissions hiện có ({assigned.length})
                                  </h4>
                                  <div className="permission-list-container">
                                    {assigned.length === 0 ? (
                                      <div className="permission-empty">
                                        Chưa có permission nào
                                      </div>
                                    ) : (
                                      assigned
                                        .filter((p) => p && getPermissionId(p))
                                        .map((p) => {
                                          const id = getPermissionId(p);
                                          const name = getPermissionName(p);
                                          return (
                                            <div key={id} className="permission-item">
                                              <span className="permission-name">{name}</span>
                                              <button
                                                onClick={() => removePermission(role.roleId, id)}
                                                className="crud-btn crud-btn-delete-sm"
                                              >
                                                Xóa
                                              </button>
                                            </div>
                                          );
                                        })
                                    )}
                                  </div>
                                </div>

                                <div className="permission-column">
                                  <h4 className="permission-title">
                                    Thêm Permission ({available.length} khả dụng)
                                  </h4>
                                  <select
                                    value=""
                                    onChange={(e) => {
                                      const id = Number(e.target.value);
                                      if (!id) return;
                                      addPermission(role.roleId, id);
                                    }}
                                    className="crud-select"
                                  >
                                    <option value="">-- Chọn Permission --</option>
                                    {available
                                      .filter((p) => p && getPermissionId(p))
                                      .map((p) => {
                                        const id = getPermissionId(p);
                                        const name = getPermissionName(p);
                                        return (
                                          <option key={id} value={id}>
                                            {name}
                                          </option>
                                        );
                                      })}
                                  </select>

                                  {available.length === 0 && assigned.length > 0 && (
                                    <div className="permission-info">
                                      Tất cả permissions đã được gán cho role này
                                    </div>
                                  )}
                                  
                                  {allPermissions.length === 0 && (
                                    <div className="permission-info">
                                      Chưa có permission nào trong hệ thống. Vui lòng tạo permission trước.
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
              </tbody>
            </table>

            {roles.length === 0 && !loading && (
              <div className="crud-empty-state">
                Chưa có role nào. Hãy tạo role mới!
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default RolePage;
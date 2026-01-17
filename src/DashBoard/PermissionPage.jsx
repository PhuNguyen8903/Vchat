import React, { useEffect, useState } from "react";
import { fetchAuthSession } from "@aws-amplify/auth";

const PermissionPage = () => {
  const [permissions, setPermissions] = useState([]);
  const [newPerm, setNewPerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState("");

  const fetchPermissions = async () => {
    try {
      setLoading(true);
      const session = await fetchAuthSession();
      const token = session?.tokens?.accessToken?.toString();
      const res = await fetch(`https://localhost:7147/api/permissions/getallpermission`, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });

      if (res.ok) {
        const data = await res.json();
        setPermissions(Array.isArray(data) ? data : []);
      } else {
        console.error("Fetch permissions failed", res.status);
      }
    } catch (err) {
      console.error("Fetch permissions error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPermissions();
  }, []);

  const addPermission = async () => {
    if (!newPerm.trim()) return;
    try {
      const session = await fetchAuthSession();
      const token = session?.tokens?.accessToken?.toString();
      const body = { Permissionname: newPerm };

      const res = await fetch(`https://localhost:7147/api/permissions/createpermission`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        const created = await res.json();
        setPermissions((prev) => [...prev, created]);
        setNewPerm("");
      } else {
        const txt = await res.text();
        console.error("Create permission failed:", res.status, txt);
      }
    } catch (err) {
      console.error("Create permission error:", err);
    }
  };

  const deletePermission = async (id) => {
    if (!window.confirm("Bạn có chắc muốn xóa permission này?")) return;
    try {
      const session = await fetchAuthSession();
      const token = session?.tokens?.accessToken?.toString();

      const res = await fetch(`https://localhost:7147/api/permissions/deletepermission?permissionId=${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });

      if (res.ok) {
        setPermissions((prev) => prev.filter((p) => (p.id ?? p.PermissionId) !== id));
      } else {
        const txt = await res.text();
        console.error("Delete permission failed:", res.status, txt);
      }
    } catch (err) {
      console.error("Delete permission error:", err);
    }
  };

  const startEdit = (id, currentName) => {
    setEditingId(id);
    setEditValue(currentName);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditValue("");
  };

  const saveEdit = async (id) => {
    if (!editValue.trim()) return;
    try {
      const session = await fetchAuthSession();
      const token = session?.tokens?.accessToken?.toString();

      const res = await fetch(
        `https://localhost:7147/api/permissions/updatepermission?permissionId=${id}`,
        {
          method: "PUT",
          headers: { 
            Authorization: `Bearer ${token}`, 
            "Content-Type": "application/json" 
          },
          body: JSON.stringify(editValue),
        }
      );

      if (res.ok) {
        setPermissions((prev) =>
          prev.map((p) => {
            const pId = p.id ?? p.PermissionId;
            if (pId === id) {
              return { ...p, permissionname: editValue, Permissionname: editValue, name: editValue };
            }
            return p;
          })
        );
        setEditingId(null);
        setEditValue("");
      } else {
        const txt = await res.text();
        console.error("Update permission failed:", res.status, txt);
      }
    } catch (err) {
      console.error("Update permission error:", err);
    }
  };

  return (
    <div className="crud-page">
      <h1 className="crud-page-title">Quản lý Permission</h1>

      <div className="crud-form">
        <input
          type="text"
          className="crud-input"
          placeholder="Nhập tên Permission..."
          value={newPerm}
          onChange={(e) => setNewPerm(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && addPermission()}
        />
        <button className="crud-btn crud-btn-add" onClick={addPermission}>
          Thêm
        </button>
      </div>

      {loading ? (
        <div className="crud-loading">Loading permissions...</div>
      ) : (
        <div className="crud-table-wrapper">
          <table className="crud-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Tên Permission</th>
                <th>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {permissions.length === 0 ? (
                <tr>
                  <td colSpan="3" className="crud-empty-state">
                    Chưa có permission nào
                  </td>
                </tr>
              ) : (
                permissions.map((p) => {
                  const id = p.id ?? p.PermissionId ?? p.permissionId;
                  const name = p.permissionname ?? p.Permissionname ?? p.name;
                  const isEditing = editingId === id;

                  return (
                    <tr key={id}>
                      <td>{id}</td>
                      <td>
                        {isEditing ? (
                          <input
                            type="text"
                            className="crud-input-inline"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onKeyPress={(e) => e.key === "Enter" && saveEdit(id)}
                            autoFocus
                          />
                        ) : (
                          name
                        )}
                      </td>
                      <td>
                        <div className="crud-actions">
                          {isEditing ? (
                            <>
                              <button
                                className="crud-btn crud-btn-save"
                                onClick={() => saveEdit(id)}
                              >
                                Lưu
                              </button>
                              <button
                                className="crud-btn crud-btn-cancel"
                                onClick={cancelEdit}
                              >
                                Hủy
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                className="crud-btn crud-btn-edit"
                                onClick={() => startEdit(id, name)}
                              >
                                Sửa
                              </button>
                              <button
                                className="crud-btn crud-btn-delete"
                                onClick={() => deletePermission(id)}
                              >
                                Xóa
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default PermissionPage;
import React, { useState, useEffect } from "react";
import { FaTimes, FaSearch, FaUserPlus } from "react-icons/fa";
import "./NewChatModal.css";

const NewChatModal = ({ token, onClose, onSelectUser }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true);
      try {
        const res = await fetch("https://localhost:7147/api/friend/List", {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (res.ok) {
          const data = await res.json();
          setUsers(data);
          setFilteredUsers(data);
        } else {
          console.error("Failed to load users:", res.status);
        }
      } catch (err) {
        console.error(" Error fetching users:", err);
        alert("Không thể tải danh sách người dùng!");
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, [token]);

  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredUsers(users);
    } else {
      const filtered = users.filter(user =>
        user.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredUsers(filtered);
    }
  }, [searchQuery, users]);

  const handleSelectUser = (user) => {
    onSelectUser(user.id);
    onClose();
  };

  return (
    <div className="new-chat-modal-overlay" onClick={onClose}>
      <div className="new-chat-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Tin nhắn mới</h3>
          <button className="close-btn" onClick={onClose}>
            <FaTimes size={20} />
          </button>
        </div>

        <div className="modal-search">
          <FaSearch className="search-icon" />
          <input
            type="text"
            placeholder="Tìm kiếm người dùng..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoFocus
          />
        </div>

        <div className="modal-users-list">
          {loading ? (
            <div className="loading">
              <div className="spinner"></div>
              <p>Đang tải danh sách người dùng...</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="no-users">
              <p>Không tìm thấy người dùng</p>
            </div>
          ) : (
            filteredUsers.map(user => (
              <div
                key={user.id}
                className="user-item"
                onClick={() => handleSelectUser(user)}
              >
                <img
                  src={user.avatar || "/default-avatar.jpg"}
                  alt={user.userName}
                  className="user-avatar"
                />
                <div className="user-info">
                  <h4>{user.userName}</h4>
                  <p>{user.email}</p>
                </div>
                <div className="add-icon-wrapper">
                  <FaUserPlus className="add-icon" />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default NewChatModal;
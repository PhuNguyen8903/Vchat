import React, { useState, useEffect } from "react";
import "./AddFriend.css";
import { FaUserPlus, FaCheck, FaTimes, FaUserFriends, FaArrowLeft, FaClock } from "react-icons/fa";
import { fetchAuthSession } from "@aws-amplify/auth";
import { useNavigate } from "react-router-dom";

const getToken = async () => {
  const session = await fetchAuthSession();
  return session.tokens?.accessToken?.toString();
};

const AddFriend = ({ userId }) => {
  const navigate = useNavigate();
  const [tab, setTab] = useState("suggestions");
  const [suggestions, setSuggestions] = useState([]);
  const [requests, setRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]); 
  const [friends, setFriends] = useState([]);

  const fetchSuggestions = async () => {
    try {
      const token = await getToken();
      const res = await fetch(`https://localhost:7147/api/friend/Stranger`, { 
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) throw new Error("Unauthorized");

      const data = await res.json();
      setSuggestions(data);
    } catch (err) {
      console.error("Error fetching strangers:", err);
    }
  };

  const fetchRequests = async () => {
    try {
      const token = await getToken();
      const res = await fetch(`https://localhost:7147/api/friend/Pending`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) throw new Error("Unauthorized");

      const data = await res.json();
      setRequests(data);
    } catch (err) {
      console.error("Error fetching pending:", err);
    }
  };

  const fetchSentRequests = async () => {
    try {
      const token = await getToken();
      const res = await fetch(`https://localhost:7147/api/friend/Request`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) throw new Error("Unauthorized");

      const data = await res.json();
      setSentRequests(data);
    } catch (err) {
      console.error("Error fetching sent requests:", err);
    }
  };

  const fetchFriends = async () => {
    try {
      const token = await getToken();
      const res = await fetch(`https://localhost:7147/api/friend/List`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) throw new Error("Unauthorized");

      const data = await res.json();
      setFriends(data);
    } catch (err) {
      console.error("Error fetching friends:", err);
    }
  };

  const handleSendRequest = async (receiverId) => {
    try {
      const token = await getToken();
      const res = await fetch(`https://localhost:7147/api/friend/Send?receiverId=${receiverId}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error("Failed to send request");
      
      await fetchSuggestions();
      await fetchSentRequests();
      alert("Đã gửi lời mời kết bạn!");
    } catch (err) {
      console.error("Error sending friend request:", err);
      alert("Không thể gửi lời mời kết bạn");
    }
  };

  const handleCancelRequest = async (requestId) => {
    try {
      const token = await getToken();
      const res = await fetch(`https://localhost:7147/api/friend/Cancel/${requestId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error("Failed to cancel request");
      
      await fetchSentRequests();
      await fetchSuggestions();
      alert("Đã hủy lời mời!");
    } catch (err) {
      console.error("Error cancelling request:", err);
      alert("Không thể hủy lời mời");
    }
  };

  const handleAcceptRequest = async (requestId) => {
    try {
      const token = await getToken();
      const res = await fetch(`https://localhost:7147/api/friend/Handle?requestId=${requestId}&status=Accepted`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error("Failed to accept request");
      
      await fetchRequests();
      await fetchFriends();
      alert("Đã chấp nhận lời mời!");
    } catch (err) {
      console.error("Error accepting request:", err);
      alert("Không thể chấp nhận lời mời");
    }
  };

  const handleRejectRequest = async (requestId) => {
    try {
      const token = await getToken();
      const res = await fetch(`https://localhost:7147/api/friend/Handle?requestId=${requestId}&status=Reject`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error("Failed to reject request");
      
      await fetchRequests();
      alert("Đã từ chối lời mời!");
    } catch (err) {
      console.error("Error rejecting request:", err);
      alert("Không thể từ chối lời mời");
    }
  };

  const handleRemoveFriend = async (friendId) => {
    if (!window.confirm("Bạn có chắc chắn muốn gỡ kết bạn?")) {
      return;
    }

    try {
      const token = await getToken();
      const res = await fetch(`https://localhost:7147/api/friend/Remove/${friendId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (!res.ok) throw new Error("Failed to remove friend");
      
      await fetchFriends();
      await fetchSuggestions(); 
      alert("Đã gỡ kết bạn!");
    } catch (err) {
      console.error("Error removing friend:", err);
      alert("Không thể gỡ kết bạn");
    }
  };

  useEffect(() => {
    fetchSuggestions();
    fetchRequests();
    fetchSentRequests();
    fetchFriends();
  }, []);

  const Tab = ({ id, label }) => (
    <div
      className={`tab-item ${tab === id ? "active" : ""}`}
      onClick={() => setTab(id)}
    >
      {label}
    </div>
  );

  // Avatar component - hiển thị ảnh hoặc chữ cái đầu
  const Avatar = ({ src, userName, size = "default" }) => {
    return src ? (
      <img 
        src={src} 
        alt={userName} 
        className={`avatar-img ${size === "large" ? "avatar-img-large" : ""}`}
      />
    ) : (
      <div className={`avatar ${size === "large" ? "avatar-large" : ""}`}>
        {userName?.[0]?.toUpperCase() || '?'}
      </div>
    );
  };

  return (
    <div className="friends-page">
      <div className="friend_sidebar">
        <button className="back-button" onClick={() => navigate("/")}>
          <FaArrowLeft /> Trở về
        </button>
        <h2>Bạn bè</h2>
        <Tab id="suggestions" label="Gợi ý" />
        <Tab id="requests" label="Lời mời nhận được" />
        <Tab id="sent" label="Đã gửi lời mời" />
        <Tab id="all" label="Tất cả bạn bè" />
      </div>

      <div className="content">
        {tab === "suggestions" && (
          <>
            <h3>Những người bạn có thể biết</h3>
            {suggestions.length > 0 ? (
              <div className="card-grid">
                {suggestions.map((u) => (
                  <div className="friend-card" key={u.id}>
                    <Avatar src={u.avatar} userName={u.userName} />
                    <h4>{u.userName}</h4>
                    <button className="btn-primary" onClick={() => handleSendRequest(u.id)}>
                      <FaUserPlus /> Kết bạn
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <FaUserFriends className="empty-icon" />
                <p>Không có gợi ý kết bạn mới</p>
                <small>Hãy thử lại sau hoặc mời bạn bè tham gia!</small>
              </div>
            )}
          </>
        )}

        {tab === "requests" && (
          <>
            <h3>Lời mời kết bạn nhận được</h3>
            {requests.length > 0 ? (
              <div className="card-grid">
                {requests.map((req) => (
                  <div className="friend-card" key={req.id}>
                    <Avatar src={req.sender?.avatar} userName={req.sender?.userName} />
                    <h4>{req.sender?.userName}</h4>
                    <p>Đã gửi lời mời đến bạn</p>
                    <div className="row-actions">
                      <button className="btn-primary" onClick={() => handleAcceptRequest(req.id)}>
                        <FaCheck /> Xác nhận
                      </button>
                      <button className="btn-secondary" onClick={() => handleRejectRequest(req.id)}>
                        <FaTimes /> Xóa
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <FaUserPlus className="empty-icon" />
                <p>Không có lời mời kết bạn</p>
                <small>Bạn chưa nhận được lời mời nào</small>
              </div>
            )}
          </>
        )}

        {tab === "sent" && (
          <>
            <h3>Lời mời đã gửi</h3>
            {sentRequests.length > 0 ? (
              <div className="card-grid">
                {sentRequests.map((req) => (
                  <div className="friend-card" key={req.id}>
                    <Avatar src={req.receiver?.avatar} userName={req.receiver?.userName} />
                    <h4>{req.receiver?.userName}</h4>
                    <p className="pending-text">
                      <FaClock /> Đang chờ phản hồi
                    </p>
                    <button className="btn-secondary" onClick={() => handleCancelRequest(req.id)}>
                      <FaTimes /> Hủy lời mời
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <FaClock className="empty-icon" />
                <p>Chưa có lời mời nào được gửi</p>
                <small>Hãy tìm và kết bạn với những người xung quanh bạn!</small>
              </div>
            )}
          </>
        )}

        {tab === "all" && (
          <>
            <h3>Tất cả bạn bè</h3>
            {friends.length > 0 ? (
              <div className="card-grid">
                {friends.map((f) => (
                  <div className="friend-card" key={f.id}>
                    <Avatar src={f.avatar} userName={f.userName} />
                    <h4>{f.userName}</h4>
                    <p>Bạn bè</p>
                    <button 
                      className="btn-secondary" 
                      onClick={() => handleRemoveFriend(f.id)}
                    >
                      <FaUserFriends /> Gỡ
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <FaUserFriends className="empty-icon" />
                <p>Bạn chưa có bạn bè nào</p>
                <small>Hãy kết bạn với những người xung quanh bạn!</small>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AddFriend;
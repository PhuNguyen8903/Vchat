import React, { useEffect, useRef, useState } from "react";
import { 
  FaArrowLeft, 
  FaPaperPlane, 
  FaEllipsisV, 
  FaTrash, 
  FaCircle, 
  FaPlus,
  FaEnvelope 
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { useChatHub } from "./useChatHub";
import NewChatModal from "./NewChatModal";
import "./Message.css";

const MessagePage = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) {
      alert("Bạn cần đăng nhập để truy cập trang chat!");
      navigate("/");
    }
  }, [token, navigate]);

  if (!token) {
    return null;
  }

  const {
    chatList,
    messages,
    selectedChat,
    selectChat,
    sendMessage,
    sendTyping,
    createConversation,
    deleteConversation,
    connection,
    isConnected
  } = useChatHub(token);

  const [input, setInput] = useState("");
  const [typingUsers, setTypingUsers] = useState({});
  const [showMenu, setShowMenu] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Auto scroll
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Typing indicator
  useEffect(() => {
    const handleTyping = (event) => {
      const { conversationId, userId } = event.detail;
      
      if (conversationId !== selectedChat) return;

      setTypingUsers(prev => ({ ...prev, [userId]: true }));

      setTimeout(() => {
        setTypingUsers(prev => {
          const copy = { ...prev };
          delete copy[userId];
          return copy;
        });
      }, 2000);
    };

    window.addEventListener("signalR-typing", handleTyping);
    return () => window.removeEventListener("signalR-typing", handleTyping);
  }, [selectedChat]);

  const handleSend = async () => {
    if (!input.trim()) return;
    await sendMessage(input);
    setInput("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e) => {
    setInput(e.target.value);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    sendTyping();
    typingTimeoutRef.current = setTimeout(() => {}, 2000);
  };

  const handleDeleteConversation = async () => {
    if (!selectedChat) return;

    const success = await deleteConversation(selectedChat);
    if (success) {
      setShowDeleteConfirm(false);
      setShowMenu(false);
    }
  };

  const handleCreateChat = async (partnerId) => {
    const conv = await createConversation(partnerId);
    if (conv) {
      selectChat(conv.id);
    }
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (showMenu && !e.target.closest('.chat-menu')) {
        setShowMenu(false);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [showMenu]);

  return (
    <div className="message-container">
      <div className="chat-sidebar">
        <div className="chat-header">
          <button className="back-btn" onClick={() => navigate(-1)}>
            <FaArrowLeft size={18} />
          </button>
          <h3>Tin nhắn</h3>

          <button 
            className="new-chat-btn" 
            onClick={() => setShowNewChatModal(true)}
            title="Tạo cuộc trò chuyện mới"
          >
            <FaPlus size={16} />
          </button>

          <div className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
            <FaCircle size={8} />
            <span>{isConnected ? 'Online' : 'Offline'}</span>
          </div>
        </div>

        <div className="chat-list">
          {chatList.length === 0 ? (
            <div className="empty-list">
              <FaEnvelope size={48} color="#ccc" style={{ marginBottom: '12px' }} />
              <p>Chưa có cuộc trò chuyện nào</p>
              <button 
                className="start-chat-btn" 
                onClick={() => setShowNewChatModal(true)}
              >
                <FaPlus size={14} /> Bắt đầu trò chuyện
              </button>
            </div>
          ) : (
            chatList.map(chat => (
              <div
                key={chat.id}
                className={`chat-item ${selectedChat === chat.id ? "active" : ""}`}
                onClick={() => selectChat(chat.id)}
              >
                <img 
                  src={chat.partnerAvatar || "/default-avatar.jpg"} 
                  alt={chat.partnerName} 
                  className="chat-avatar" 
                />
                <div className="chat-info">
                  <h4>{chat.partnerName}</h4>
                  <p className="last-message">
                    {chat.lastMessage || "Chưa có tin nhắn"}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="chat-main">
        {selectedChat ? (
          <>
            <div className="chat-topbar">
              <img
                src={chatList.find(c => c.id === selectedChat)?.partnerAvatar || "/default-avatar.jpg"}
                className="chat-avatar"
                alt=""
              />
              <h4>{chatList.find(c => c.id === selectedChat)?.partnerName}</h4>


              <div className="chat-menu">
                <button 
                  className="menu-btn" 
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowMenu(!showMenu);
                  }}
                  title="Tùy chọn"
                >
                  <FaEllipsisV size={16} />
                </button>

                {showMenu && (
                  <div className="menu-dropdown">
                    <button 
                      className="menu-item delete"
                      onClick={() => {
                        setShowDeleteConfirm(true);
                        setShowMenu(false);
                      }}
                    >
                      <FaTrash size={14} />
                      <span>Xóa cuộc trò chuyện</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="chat-body">
              {messages.length === 0 ? (
                <div className="empty-messages">
                  <p>Chưa có tin nhắn nào. Hãy bắt đầu trò chuyện!</p>
                </div>
              ) : (
                messages.map((msg, idx) => (
                  <div
                    key={msg.id || idx}
                    className={`message-bubble ${msg.isMine ? "me" : "them"}`}
                  >
                    {!msg.isMine && (
                      <div className="message-avatar">
                        <img 
                          src={msg.senderAvatar || "/default-avatar.jpg"} 
                          alt={msg.senderName}
                          className="avatar-small"
                        />
                      </div>
                    )}
                    <div className="message-content">
                      <p>{msg.content}</p>
                      <span className="time">
                        {new Date(msg.sentAt).toLocaleTimeString('vi-VN', {
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                        {msg.isMine && msg.isSeen && (
                          <span className="seen-icon"> ✓✓</span>
                        )}
                      </span>
                    </div>
                  </div>
                ))
              )}

              {Object.keys(typingUsers).length > 0 && (
                <div className="typing-indicator">
                  <span>Đang gõ</span>
                  <span className="dots">
                    <span>.</span>
                    <span>.</span>
                    <span>.</span>
                  </span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            <div className="chat-input">
              <input
                type="text"
                placeholder="Nhập tin nhắn..."
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                disabled={!isConnected}
              />
              <button 
                onClick={handleSend} 
                disabled={!isConnected || !input.trim()}
              >
                <FaPaperPlane size={18} />
              </button>
            </div>
          </>
        ) : (
          <div className="empty-chat">
            <div className="empty-chat-content">
              <FaEnvelope size={64} color="#999" />
              <p>Chọn một cuộc trò chuyện để bắt đầu</p>
            </div>
          </div>
        )}
      </div>

      {showNewChatModal && (
        <NewChatModal
          token={token}
          onClose={() => setShowNewChatModal(false)}
          onSelectUser={handleCreateChat}
        />
      )}


      {showDeleteConfirm && (
        <div className="modal-overlay" onClick={() => setShowDeleteConfirm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Xác nhận xóa</h3>
            <p>Bạn có chắc chắn muốn xóa cuộc trò chuyện này?</p>
            <p className="warning">Tất cả tin nhắn sẽ bị xóa vĩnh viễn!</p>
            <div className="modal-actions">
              <button 
                className="btn-cancel"
                onClick={() => setShowDeleteConfirm(false)}
              >
                Hủy
              </button>
              <button 
                className="btn-delete"
                onClick={handleDeleteConversation}
              >
                Xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MessagePage;
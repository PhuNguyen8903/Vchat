import React, { useState, useEffect } from "react";
import { FaCog, FaArrowLeft, FaUserPlus, FaUsers, FaImage, FaVideo, FaThLarge, FaEnvelope, FaPhone, FaCamera, FaHeart, FaComment, FaShare, FaTrash } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { fetchAuthSession } from "@aws-amplify/auth";
import "./UserProfile.css";

const UserProfile = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("posts");
  const [user, setUser] = useState(null);
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [postContent, setPostContent] = useState("");
  const [selectedImages, setSelectedImages] = useState([]);
  const [uploadingPost, setUploadingPost] = useState(false);
  const [likedPosts, setLikedPosts] = useState(new Set());

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const { tokens } = await fetchAuthSession();
      
      if (!tokens?.accessToken) {
        throw new Error("No access token");
      }

      const token = tokens.accessToken.toString();

      // Fetch User Info
      const userRes = await fetch("https://localhost:7147/api/user/GetCurrentUser", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!userRes.ok) throw new Error("Failed to fetch user");

      const userData = await userRes.json();
      setUser(userData);

      // Fetch Friends List
      const friendsRes = await fetch("https://localhost:7147/api/friend/List", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (friendsRes.ok) {
        const friendsData = await friendsRes.json();
        setFriends(friendsData || []);
      }
      
      loadUserPosts(token, userData.id);
    } catch (e) {
      console.error("Error loading profile:", e);
      alert("Bạn cần đăng nhập để xem trang hồ sơ!");
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

const handleRemoveFriend = async (friendId) => {
    if (!window.confirm("Bạn có chắc chắn muốn gỡ kết bạn?")) {
      return;
    }

    try {
      const token = await getToken();friend-card-full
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

  const loadUserPosts = async (token, userId) => {
    try {
      setLoadingPosts(true);
      const res = await fetch(`https://localhost:7147/api/post/user/${userId}?limit=20`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setPosts(data.data || []);
        
        // Check like status for all posts
        if (data.data && data.data.length > 0) {
          checkLikeStatus(token, data.data);
        }
      }
    } catch (err) {
      console.error("Error loading posts:", err);
    } finally {
      setLoadingPosts(false);
    }
  };

  const checkLikeStatus = async (token, postsToCheck) => {
    try {
      const likedPostIds = new Set();
      
      for (const post of postsToCheck) {
        const res = await fetch(
          `https://localhost:7147/api/post/${post.postId}/like/check`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        
        if (res.ok) {
          const data = await res.json();
          if (data.isLiked) {
            likedPostIds.add(post.postId);
          }
        }
      }
      
      setLikedPosts(likedPostIds);
    } catch (err) {
      console.error("Error checking like status:", err);
    }
  };

  const handleLikePost = async (post) => {
    try {
      const { tokens } = await fetchAuthSession();
      const token = tokens.accessToken.toString();
      
      const isLiked = likedPosts.has(post.postId);
      
      const res = await fetch(
        `https://localhost:7147/api/post/${post.userId}/${post.postId}/like`,
        {
          method: isLiked ? "DELETE" : "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.ok) {
        // Update local state
        const newLikedPosts = new Set(likedPosts);
        if (isLiked) {
          newLikedPosts.delete(post.postId);
        } else {
          newLikedPosts.add(post.postId);
        }
        setLikedPosts(newLikedPosts);
        
        // Update post like count
        setPosts((prev) =>
          prev.map((p) =>
            p.postId === post.postId
              ? {
                  ...p,
                  likeCount: isLiked ? p.likeCount - 1 : p.likeCount + 1,
                }
              : p
          )
        );
      } else {
        const error = await res.json();
        console.error("Like error:", error);
      }
    } catch (err) {
      console.error("Error liking post:", err);
      alert("Lỗi khi thích bài đăng");
    }
  };

  const handleCreatePost = async () => {
    if (!postContent.trim() && selectedImages.length === 0) {
      alert("Vui lòng nhập nội dung hoặc chọn hình ảnh");
      return;
    }

    try {
      setUploadingPost(true);
      const { tokens } = await fetchAuthSession();
      const token = tokens.accessToken.toString();
      
      const formData = new FormData();
      if (postContent.trim()) {
        formData.append("Content", postContent);
      }
      
      selectedImages.forEach((image) => {
        formData.append("Images", image);
      });

      const res = await fetch("https://localhost:7147/api/post", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (res.ok) {
        const result = await res.json();
        setPosts((prev) => [result.data, ...prev]);
        
        setPostContent("");
        setSelectedImages([]);
        setShowCreatePost(false);
        
        alert("Đăng bài thành công!");
      } else {
        const error = await res.json();
        alert(error.message || "Lỗi khi đăng bài");
      }
    } catch (err) {
      console.error("Error creating post:", err);
      alert("Lỗi khi đăng bài");
    } finally {
      setUploadingPost(false);
    }
  };

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files);
    
    if (files.length + selectedImages.length > 10) {
      alert("Chỉ được upload tối đa 10 hình");
      return;
    }
    
    setSelectedImages((prev) => [...prev, ...files]);
  };

  const removeImage = (index) => {
    setSelectedImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDeletePost = async (post) => {
    if (!window.confirm("Bạn có chắc muốn xóa bài đăng này?")) return;

    try {
      const { tokens } = await fetchAuthSession();
      const token = tokens.accessToken.toString();
      
      const res = await fetch(
        `https://localhost:7147/api/post/${post.userId}/${post.postId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.ok) {
        setPosts((prev) => prev.filter((p) => 
          !(p.userId === post.userId && p.postId === post.postId)
        ));
        alert("Xóa bài đăng thành công");
      } else {
        const error = await res.json();
        alert(error.message || "Không thể xóa bài đăng");
      }
    } catch (err) {
      console.error("Error deleting post:", err);
      alert("Lỗi khi xóa bài đăng");
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Đang tải...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="error-container">
        <p>Không thể tải thông tin người dùng</p>
        <button onClick={() => navigate("/")}>Quay lại</button>
      </div>
    );
  }

  const tabs = [
    { id: "posts", label: "Bài viết", icon: FaThLarge },
    { id: "friends", label: "Bạn bè", icon: FaUsers },
  ];

  return (
    <div className="profile-page">
      <div className="top-bar">
        <button className="back-btn" onClick={() => navigate(-1)}>
          <FaArrowLeft size={20} />
        </button>
        <button className="settings-btn-top" onClick={() => navigate("/setting")}>
          <FaCog size={20} />
        </button>
      </div>

      <div className="profile-container">
        <div className="profile-content">
          <div className="avatar-section">
            <div className="avatar-wrapper">
              {user.avatar ? (
                <img 
                  src={user.avatar}
                  alt="Avatar" 
                  className="avatar-image"
                />
              ) : (
                <div className="avatar-placeholder">
                  <span className="avatar-letter">
                    {user.username?.[0]?.toUpperCase() || "U"}
                  </span>
                </div>
              )}
            </div>
          </div>
          <h1>{user.username}</h1>
          <div className="profile-tabs-divider"></div>
          <div className="profile-tabs">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`tab-button ${activeTab === tab.id ? "active" : ""}`}
                >
                  <Icon size={16} />
                  <span>{tab.label}</span>
                  {activeTab === tab.id && <div className="tab-active-bar"></div>}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="main-content-area">
        <div className="content-grid">
          {activeTab === "posts" && (
            <div className="sidebar-left">
              <div className="info-card friends-card">
                <div className="card-header">
                  <h2 className="card-title">Bạn bè</h2>
                  <a href="#" className="link-see-all" onClick={(e) => { 
                    e.preventDefault(); 
                    setActiveTab("friends");
                  }}>
                    Xem tất cả
                  </a>
                </div>
                <p className="friends-subtitle">{friends.length} người bạn</p>
                {friends.length > 0 ? (
                  <div className="friends-grid">
                    {friends.slice(0, 9).map((friend) => (
                      <div 
                        key={friend.id} 
                        className="friend-card-mini"
                        onClick={() => navigate(`/profile/${friend.id}`)}
                        style={{ cursor: 'pointer' }}
                      >
                        {friend.avatar ? (
                          <img 
                            src={friend.avatar} 
                            alt={friend.userName}
                            className="friend-mini-avatar"
                          />
                        ) : (
                          <div className="friend-mini-avatar-placeholder">
                            {friend.userName?.[0]?.toUpperCase() || '?'}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="info-empty">Chưa có bạn bè nào</p>
                )}
              </div>
            </div>
          )}

          <div className="main-content" style={{ gridColumn: activeTab === "friends" ? "1 / -1" : "auto" }}>
            {activeTab === "friends" ? (
              <div className="friends-full-list">
                <div className="friends-full-header">
                  <div>
                    <h2 className="friends-full-title">Bạn bè</h2>
                    <p className="friends-full-count">{friends.length} người bạn</p>
                  </div>
                </div>
                {friends.length > 0 ? (
                  <div className="friends-full-grid">
                    {friends.map((friend) => (
                      <div 
                        key={friend.id} 
                        className="friend-card-full"
                      >
                        {friend.avatar ? (
                          <img 
                            src={friend.avatar} 
                            alt={friend.userName}
                            className="friend-card-full-avatar"
                          />
                        ) : (
                          <div className="friend-card-full-avatar-placeholder">
                            {friend.userName?.[0]?.toUpperCase() || '?'}
                          </div>
                        )}
                        <div className="friend-card-full-info">
                          <h4>{friend.userName}</h4>
                          {friend.email && <p>{friend.email}</p>}
                        </div>

                        <button className="remove-friend-btn" onClick={() => handleRemoveFriend(friend.id)}>
                          <FaTrash /> Gỡ bạn
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="posts-empty">
                    <div className="empty-icon">👥</div>
                    <p className="empty-title">Chưa có bạn bè nào</p>
                    <p className="empty-subtitle">Hãy kết bạn với người khác để xem họ ở đây!</p>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="create-post-box-profile">
                  <div className="create-post-header-profile">
                    <img
                      src={user.avatar || "/default-avatar.png"}
                      alt="avatar"
                      className="avatar-small-profile"
                    />
                    <button
                      className="create-post-btn-profile"
                      onClick={() => setShowCreatePost(true)}
                    >
                      Bạn đang nghĩ gì?
                    </button>
                  </div>
                </div>

                {showCreatePost && (
                  <div className="create-post-modal-profile">
                    <div className="modal-content-profile">
                      <div className="modal-header-profile">
                        <h3>Tạo bài đăng</h3>
                        <button
                          className="close-btn-profile"
                          onClick={() => {
                            setShowCreatePost(false);
                            setPostContent("");
                            setSelectedImages([]);
                          }}
                        >
                          ×
                        </button>
                      </div>

                      <div className="modal-body-profile">
                        <textarea
                          placeholder="Bạn đang nghĩ gì?"
                          value={postContent}
                          onChange={(e) => setPostContent(e.target.value)}
                          rows={4}
                          className="post-textarea-profile"
                        />

                        {selectedImages.length > 0 && (
                          <div className="image-preview-container-profile">
                            {selectedImages.map((image, index) => (
                              <div key={index} className="image-preview-profile">
                                <img
                                  src={URL.createObjectURL(image)}
                                  alt={`preview-${index}`}
                                />
                                <button
                                  className="remove-image-btn-profile"
                                  onClick={() => removeImage(index)}
                                >
                                  ×
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="post-actions-profile">
                          <label className="image-upload-btn-profile">
                            <FaImage /> Thêm ảnh/video
                            <input
                              type="file"
                              accept="image/*,video/*"
                              multiple
                              onChange={handleImageSelect}
                              style={{ display: "none" }}
                            />
                          </label>
                        </div>

                        <button
                          className="submit-post-btn-profile"
                          onClick={handleCreatePost}
                          disabled={uploadingPost}
                        >
                          {uploadingPost ? "Đang đăng..." : "Đăng"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="posts-card">
                  {loadingPosts ? (
                    <div className="posts-loading">
                      <div className="spinner-small"></div>
                      <p>Đang tải bài đăng...</p>
                    </div>
                  ) : posts.length === 0 ? (
                    <div className="posts-empty">
                      <div className="empty-icon">📝</div>
                      <p className="empty-title">Chưa có bài viết nào</p>
                      <p className="empty-subtitle">Bắt đầu chia sẻ khoảnh khắc của bạn với bạn bè!</p>
                    </div>
                  ) : (
                    <div className="posts-list-profile">
                      {posts.map((post) => (
                        <div key={`${post.userId}-${post.postId}`} className="post-card-profile">
                          <div className="post-header-profile">
                            <div className="post-author-profile">
                              <img
                                src={post.userAvatar || "/default-avatar.png"}
                                alt={post.userName}
                                className="avatar-small-profile"
                              />
                              <div>
                                <h4>{post.userName}</h4>
                                <p className="post-time-profile">{post.timeAgo}</p>
                              </div>
                            </div>
                            
                            <button
                              className="delete-post-btn-profile"
                              onClick={() => handleDeletePost(post)}
                            >
                              <FaTrash />
                            </button>
                          </div>

                          <div className="post-content-profile">
                            <p>{post.content}</p>
                          </div>

                          {post.mediaUrls && post.mediaUrls.length > 0 && (
                            <div className="post-images-profile">
                              {post.mediaUrls.map((url, index) => (
                                <img
                                  key={index}
                                  src={url}
                                  alt={`post-media-${index}`}
                                  className="post-image-profile"
                                />
                              ))}
                            </div>
                          )}

                          <div className="post-stats-profile">
                            <span>{post.likeCount} lượt thích</span>
                            <span>{post.commentCount} bình luận</span>
                          </div>

                          <div className="post-actions-bar-profile">
                            <button 
                              className={`post-action-btn-profile ${likedPosts.has(post.postId) ? 'liked' : ''}`}
                              onClick={() => handleLikePost(post)}
                            >
                              <FaHeart /> {likedPosts.has(post.postId) ? 'Đã thích' : 'Thích'}
                            </button>
                            <button className="post-action-btn-profile">
                              <FaComment /> Bình luận
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
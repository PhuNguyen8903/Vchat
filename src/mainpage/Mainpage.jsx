import React, { useState, useEffect } from "react";
import {
  FaBell,
  FaUserFriends,
  FaEnvelope,
  FaUserCircle,
  FaImage,
  FaHeart,
  FaComment,
  FaShare,
  FaTrash,
  FaChartBar,
} from "react-icons/fa";
import { FiSearch } from "react-icons/fi";
import "./Mainpage.css";
import { getCurrentUser, signOut, fetchAuthSession } from "@aws-amplify/auth";
import { useNavigate } from "react-router-dom";

const Mainpage = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userData, setUserData] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [nextTimestamp, setNextTimestamp] = useState(null);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [postContent, setPostContent] = useState("");
  const [selectedImages, setSelectedImages] = useState([]);
  const [uploadingPost, setUploadingPost] = useState(false);
  const [likedPosts, setLikedPosts] = useState(new Set());
  const navigate = useNavigate();

  // Avatar fallback component
  const AvatarImage = ({ src, alt, className }) => {
    const defaultAvatar = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Ccircle cx='20' cy='20' r='20' fill='%23ddd'/%3E%3Ctext x='20' y='26' text-anchor='middle' fill='%23666' font-size='18'%3E👤%3C/text%3E%3C/svg%3E";
    
    return (
      <img 
        src={src || defaultAvatar} 
        alt={alt} 
        className={className}
        onError={(e) => { e.target.src = defaultAvatar; }}
      />
    );
  };

  useEffect(() => {
    const checkSession = async () => {
      try {
        const savedToken = localStorage.getItem("token");
        if (!savedToken) {
          console.log("Chưa lấy được token");
          try {
            await signOut();
          } catch {}
          localStorage.clear();
          setIsLoggedIn(false);
          setLoading(false);
          return;
        }
        const user = await getCurrentUser().catch(() => null);
        if (!user) {
          console.log("Cognito session không tồn tại");
          localStorage.clear();
          setIsLoggedIn(false);
          setLoading(false);
          return;
        }

        const session = await fetchAuthSession();
        const token = session?.tokens?.accessToken?.toString();

        if (!token) {
          console.log("Không lấy được token");
          localStorage.clear();
          await signOut();
          setIsLoggedIn(false);
          setLoading(false);
          return;
        }

        const res = await fetch(
          "https://localhost:7147/api/user/GetCurrentUser",
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (res.ok) {
          const data = await res.json();
          console.log("User Data:", data); // Debug log
          setIsLoggedIn(true);
          setUserData(data);

          if (token !== savedToken) {
            localStorage.setItem("token", token);
          }
          
          // Load posts after login success
          loadPosts(token);
          setLoading(false);
        } else if (res.status === 401) {
          console.log("401");
          localStorage.clear();
          await signOut();
          setIsLoggedIn(false);
          setLoading(false);
        }
      } catch (err) {
        console.error("Lỗi session:", err);
        setIsLoggedIn(false);
        setLoading(false);
      }
    };
    checkSession();
  }, []);

  const checkLikeStatus = async (token, postsToCheck) => {
    try {
      const likedPostIds = new Set();
      
      for (const post of postsToCheck) {
        const res = await fetch(
          `https://localhost:7147/api/post/${post.postId}/like/check`,
          {
            headers: {
              "Content-Type": "application/json",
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

  // Load posts from API
  const loadPosts = async (token = null, loadMore = false) => {
    try {
      setLoadingPosts(true);
      
      const authToken = token || localStorage.getItem("token");
      const url = loadMore && nextTimestamp
        ? `https://localhost:7147/api/post/feed?limit=10&lastTimestamp=${nextTimestamp}`
        : `https://localhost:7147/api/post/feed?limit=10`;

      const res = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: authToken ? `Bearer ${authToken}` : "",
        },
      });

      if (res.ok) {
        const data = await res.json();
        
        if (loadMore) {
          setPosts((prev) => [...prev, ...data.data]);
        } else {
          setPosts(data.data);
        }
        
        setNextTimestamp(data.nextTimestamp);
        
        // Check like status
        if (authToken && data.data && data.data.length > 0) {
          checkLikeStatus(authToken, data.data);
        }
      } else {
        console.error("Failed to load posts");
      }
    } catch (err) {
      console.error("Error loading posts:", err);
    } finally {
      setLoadingPosts(false);
    }
  };

  const handleLikePost = async (post) => {
    if (!isLoggedIn) {
      alert("Vui lòng đăng nhập để thích bài viết");
      navigate("/login");
      return;
    }
    try {
      const token = localStorage.getItem("token");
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
        const newLikedPosts = new Set(likedPosts);
        if (isLiked) {
          newLikedPosts.delete(post.postId);
        } else {
          newLikedPosts.add(post.postId);
        }
        setLikedPosts(newLikedPosts);
        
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
      }
    } catch (err) {
      console.error("Error liking post:", err);
    }
  };

  // Create new post
  const handleCreatePost = async () => {
    if (!postContent.trim() && selectedImages.length === 0) {
      alert("Vui lòng nhập nội dung hoặc chọn hình ảnh");
      return;
    }

    try {
      setUploadingPost(true);
      const token = localStorage.getItem("token");
      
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
        
        // Add new post to top of feed
        setPosts((prev) => [result.data, ...prev]);
        
        // Reset form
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

  // Handle image selection
  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files);
    
    if (files.length + selectedImages.length > 10) {
      alert("Chỉ được upload tối đa 10 hình");
      return;
    }
    
    setSelectedImages((prev) => [...prev, ...files]);
  };

  // Remove selected image
  const removeImage = (index) => {
    setSelectedImages((prev) => prev.filter((_, i) => i !== index));
  };

  // Delete post
  const handleDeletePost = async (post) => {
    if (!window.confirm("Bạn có chắc muốn xóa bài đăng này?")) return;

    try {
      const token = localStorage.getItem("token");
      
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
        setPosts((prev) => prev.filter((p) => p.postId !== post.postId));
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

  const handleLogout = async () => {
    try {
      await signOut();
      localStorage.clear();
      setIsLoggedIn(false);
      setUserData(null);
      window.location.href = "/";
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuOpen && !e.target.closest(".user-menu")) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [menuOpen]);

  const isAdmin =
    Array.isArray(userData?.roles) &&
    userData.roles.includes("Admin");


  // Loading state
  if (loading) {
    return (
      <div className="container">
        <div className="navbar">
          <div className="logo" onClick={() => navigate("/")}>
          <span className="logo-text">VChat</span>
        </div>
        </div>
        <div className="body">
          <div className="feed">
            <div style={{ textAlign: "center", padding: "40px" }}>
              <p>Đang tải...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="navbar">
        <div className="logo" onClick={() => navigate("/")}>
          <span className="logo-text">VChat</span>
        </div>
        <div className="actions">
        {isLoggedIn ? (
          <div className="user-menu">
          <FaUserCircle
           size={25}
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen(!menuOpen);
            }}
          />
          {menuOpen && (
          <div className="menu-dropdown">
            <div className="user-info">
              <strong>{userData?.username}</strong>
              <p>{userData?.email}</p>
            </div>
            <button className="menu-btn menu-btn-profile" onClick={() => navigate("/profile")}>
              Profile
            </button>
            <button className="menu-btn menu-btn-logout" onClick={handleLogout}>
              Log out
            </button>
          </div>
          )}
          </div>
          ):(
          <div className="auth-buttons">
            <button className="btn-login" onClick={() => navigate("/login")}>
              Đăng nhập
            </button>
            <button className="btn-register" onClick={() => navigate("/register")}>
              Đăng ký
            </button>
          </div>
          )}
          </div>
      </div>
      <div className="main-layout">
        <div className="sidebar">
          <button className="sidebar-btn" onClick={() => navigate("/friends")}>
            <FaUserFriends /> <span>Bạn bè</span>
          </button>
          <button
            className="sidebar-btn"
            onClick={() => navigate("/messagepage")}
          >
            <FaEnvelope /> <span>Tin nhắn</span>
          </button>
          {isAdmin && (
            <button
              className="sidebar-btn sidebar-btn-admin"
              onClick={() => navigate("/dashboard")}
            >
              <FaChartBar /> <span>Dashboard</span>
            </button>
          )}
        </div>
        <div className="body">
          <div className="feed">
            {isLoggedIn && (
              <div className="create-post-container">
                <div className="create-post-header">
                  <AvatarImage
                    src={userData?.avatar}
                    alt="avatar"
                    className="avatar-small"
                  />
                  <button
                    className="create-post-btn"
                    onClick={() => setShowCreatePost(true)}
                  >
                    Bạn đang nghĩ gì?
                  </button>
                </div>

                {showCreatePost && (
                  <div className="create-post-modal">
                    <div className="modal-content">
                      <div className="modal-header-create">
                        <h3>Tạo bài đăng</h3>
                        <button
                          className="close-create-btn"
                          onClick={() => {
                            setShowCreatePost(false);
                            setPostContent("");
                            setSelectedImages([]);
                          }}
                        >
                          ×
                        </button>
                      </div>

                      <div className="modal-text-body">
                        <textarea
                          placeholder="Bạn đang nghĩ gì?"
                          value={postContent}
                          onChange={(e) => setPostContent(e.target.value)}
                          rows={4}
                          className="post-textarea"
                        />

                        {selectedImages.length > 0 && (
                          <div className="image-preview-container">
                            {selectedImages.map((image, index) => (
                              <div key={index} className="image-preview">
                                <img
                                  src={URL.createObjectURL(image)}
                                  alt={`preview-${index}`}
                                />
                                <button
                                  className="remove-image-btn"
                                  onClick={() => removeImage(index)}
                                >
                                  ×
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="post-actions">
                          <label className="image-upload-btn">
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
                          className="submit-post-btn"
                          onClick={handleCreatePost}
                          disabled={uploadingPost}
                        >
                          {uploadingPost ? "Đang đăng..." : "Đăng"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
            <div className="posts-container">
              {loadingPosts && posts.length === 0 ? (
                <div style={{ textAlign: "center", padding: "40px" }}>
                  <p>Đang tải bài đăng...</p>
                </div>
              ) : posts.length === 0 ? (
                <div style={{ textAlign: "center", padding: "40px", color: "#666", background: "white", borderRadius: "8px" }}>
                  <p>Chưa có bài đăng nào</p>
                  {isLoggedIn && <p style={{ fontSize: "14px", color: "#666" }}>Hãy là người đầu tiên đăng bài!</p>}
                </div>
              ) : (
                posts.map((post) => (
                  <div key={post.postId} className="post-card">
                    <div className="post-header">
                      <div className="post-author">
                        <AvatarImage
                          src={post.userAvatar}
                          alt={post.userName}
                          className="avatar-small"
                        />
                        <div>
                          <h4>{post.userName}</h4>
                          <p className="post-time">{post.timeAgo}</p>
                        </div>
                      </div>
                      
                      {userData?.id === post.userId && (
                        <button
                          className="delete-post-btn"
                          onClick={() => handleDeletePost(post)}
                        >
                          <FaTrash />
                        </button>
                      )}
                    </div>

                    <div className="post-content">
                      <p>{post.content}</p>
                    </div>

                    {post.mediaUrls && post.mediaUrls.length > 0 && (
                      <div className="post-images">
                        {post.mediaUrls.map((url, index) => (
                          <img
                            key={index}
                            src={url}
                            alt={`post-media-${index}`}
                            className="post-image"
                            onError={(e) => {
                              e.target.style.display = 'none';
                            }}
                          />
                        ))}
                      </div>
                    )}

                    <div className="post-stats">
                      <span>{post.likeCount} lượt thích</span>
                      <span>{post.commentCount} bình luận</span>
                    </div>

                    <div className="post-actions-bar">
                      <button 
                        className={`post-action-btn ${likedPosts.has(post.postId) ? 'liked' : ''}`}
                        onClick={() => handleLikePost(post)}
                      >
                        <FaHeart /> {likedPosts.has(post.postId) ? 'Đã thích' : 'Thích'}
                      </button>
                      <button className="post-action-btn">
                        <FaComment /> Bình luận
                      </button>
                      <button className="post-action-btn">
                        <FaShare /> Chia sẻ
                      </button>
                    </div>
                  </div>
                ))
              )}
              {nextTimestamp && !loadingPosts && (
                <button
                  className="load-more-btn"
                  onClick={() => loadPosts(null, true)}
                >
                  Xem thêm
                </button>
              )}

              {loadingPosts && posts.length > 0 && (
                <div style={{ textAlign: "center", padding: "20px" }}>
                  <p>Đang tải thêm...</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Mainpage;
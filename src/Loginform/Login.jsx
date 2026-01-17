import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signIn, signInWithRedirect, fetchAuthSession } from "@aws-amplify/auth";
import "./LoginForm.css";

const Login = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { isSignedIn } = await signIn({ username, password });

      if (!isSignedIn) {
        setError("Đăng nhập không thành công");
        setLoading(false);
        return;
      }

      const session = await fetchAuthSession();
      const accessToken = session?.tokens?.accessToken?.toString();

      if (!accessToken) {
        setError("Không lấy được token");
        setLoading(false);
        return;
      }

      const response = await fetch(
        "https://localhost:7147/api/user/GetCurrentUser",
        {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${accessToken}`,  
            "Content-Type": "application/json"
          }
        }
      );

      if (!response.ok) {
        throw new Error("Failed to get user info");
      }

      const userData = await response.json();

      localStorage.setItem("token", accessToken);
      localStorage.setItem("userId", userData.id.toString());
      if (userData.avatar) localStorage.setItem("avatar", userData.avatar);

      setLoading(false);
      navigate("/");

    } catch (err) {
      console.error("Login error:", err);
      setError(err.message || "Đăng nhập thất bại");
      setLoading(false);
    }
  };


  return (
    <div className="login-container">
      <div className="login-card">
        <h2>Đăng nhập</h2>

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label>Tên đăng nhập</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Nhập username"
              required
              disabled={loading}
              autoComplete="username"
            />
          </div>

          <div className="form-group">
            <label>Mật khẩu</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              required
              disabled={loading}
              autoComplete="current-password"
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? "Đang đăng nhập..." : "Đăng nhập"}
          </button>
        </form>

        <div className="register-link">
          Chưa có tài khoản? <a href="/register">Đăng ký ngay</a>
        </div>
      </div>
    </div>
  );
};

export default Login;

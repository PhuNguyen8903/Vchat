import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { signOut } from "@aws-amplify/auth";
import "./ChangeP.css";

const ChangePass = () => {
  const navigate = useNavigate();

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [countdown, setCountdown] = useState(10);

  // Gửi yêu cầu đổi mật khẩu
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      setMessage("Mật khẩu mới và xác nhận không trùng khớp!");
      return;
    }

    try {
      const token = localStorage.getItem("access_token");

      const response = await fetch("https://localhost:7147/api/user/changepassword", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ oldPassword, newPassword }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        setMessage(errorData.message || "Đổi mật khẩu thất bại!");
        return;
      }

      setShowModal(true);
      setMessage("");
    } catch (err) {
      console.error(err);
      setMessage("Không thể kết nối tới máy chủ!");
    }
  };

  // Tự động đếm ngược 10s rồi đăng xuất
  useEffect(() => {
    if (showModal) {
      let timeLeft = 10;
      setCountdown(timeLeft);

      const interval = setInterval(() => {
        timeLeft--;
        setCountdown(timeLeft);

        if (timeLeft <= 0) {
          clearInterval(interval);
          handleAutoLogout();
        }
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [showModal]);


  const handleAutoLogout = async () => {
    try {
      await signOut(); // Xóa session Cognito trên trình duyệt
    } catch (err) {
      console.warn("Amplify signOut error:", err);
    }
    localStorage.clear(); // Xóa access_token, refresh_token
    navigate("/login");
  };


  const handleOk = () => {
    handleAutoLogout();
  };

  return (
    <div className="Changepass-container">
      <div className="wrapper-Changepass">
        <form onSubmit={handleSubmit}>
          <h1>Change Password</h1>

          <div className="input-box">
            <input
              type="password"
              placeholder="Old Password"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              required
            />
          </div>

          <div className="input-box">
            <input
              type="password"
              placeholder="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>

          <div className="input-box">
            <input
              type="password"
              placeholder="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <button className="SubmitBtn" type="submit">
            Đổi mật khẩu
          </button>

          {message && <p className="message error">{message}</p>}
        </form>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>Đổi mật khẩu thành công!</h2>
            <p>Bạn sẽ được chuyển về trang đăng nhập sau {countdown} giây...</p>
            <button onClick={handleOk}>OK</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChangePass;

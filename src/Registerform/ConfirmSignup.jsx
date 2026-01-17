import React, { useState } from "react";
import "./confirm.css";
import { useLocation, useNavigate } from "react-router-dom";

const ConfirmAccount = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Lấy username từ trang đăng ký
  const username = location.state?.username || "";
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");

  // Gửi request xác nhận OTP
  const handleConfirm = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch("https://localhost:7147/api/user/confirm",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: username,
            confirmationCode: code,
          }),
        }
      );

      const data = await res.json();

      if (res.ok) {
        setMessage("Xác nhận thành công! Đang chuyển hướng...");
        setTimeout(() => navigate("/login"), 1500);
      } else {
        setMessage(data.message || "Mã OTP không hợp lệ hoặc đã hết hạn");
      }
    } catch (err) {
      console.error("Confirm error:", err);
      setMessage("Lỗi kết nối server: " + err.message);
    }
  };

  // Gửi lại mã xác nhận
  const handleResend = async () => {
    try {
      const res = await fetch("https://localhost:7147/api/user/resendcode",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username }),
        }
      );

      const data = await res.json();
      if (res.ok) {
        setMessage("Mã xác nhận mới đã được gửi lại.");
      } else {
        setMessage(data.message || "Không thể gửi lại mã xác nhận.");
      }
    } catch (err) {
      console.error("Resend error:", err);
      setMessage("Lỗi kết nối server: " + err.message);
    }
  };

  return (
    <div className="wrapper-login">
      <form onSubmit={handleConfirm}>
        <h1>Xác nhận tài khoản</h1>
        <p>
          OTP đã được gửi đến email hoặc số điện thoại của <b>{username}</b>
        </p>

        <div className="input-box">
          <input
            type="text"
            placeholder="Nhập mã xác thực"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
        </div>

        <button className="Loginbtn" type="submit">
          Xác nhận
        </button>
        <button className="GGsigin" type="button" onClick={handleResend}>
          Gửi lại mã
        </button>

        {message && <p>{message}</p>}
      </form>
    </div>
  );
};

export default ConfirmAccount;

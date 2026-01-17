// src/Profile/ChangeEmail.jsx
import React, { useState } from "react";
import { FaArrowLeft, FaEnvelope, FaCheckCircle } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import "./changeemail.css";

const ChangeEmail = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: nhập email, 2: nhập code
  const [newEmail, setNewEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Bước 1: Gửi yêu cầu đổi email
  const handleSendCode = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      setError("Email không hợp lệ");
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error("Vui lòng đăng nhập lại");
      }

      // Gọi API backend để gửi mã xác thực
      const response = await fetch('https://localhost:7147/api/user/send-email-code', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ newEmail })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Không thể gửi mã xác thực");
      }

      setSuccess("Mã xác thực đã được gửi tới email mới!");
      setStep(2); // Chuyển sang bước nhập code
    } catch (err) {
      console.error("Error sending code:", err);
      setError(err.message || "Không thể gửi mã xác thực. Vui lòng thử lại");
    } finally {
      setLoading(false);
    }
  };

  // Bước 2: Xác thực code và cập nhật email
  const handleVerifyCode = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!verificationCode || verificationCode.length !== 6) {
      setError("Vui lòng nhập mã xác thực 6 số");
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error("Vui lòng đăng nhập lại");
      }

      // Bước 1: Verify code với Cognito qua API backend
      const verifyResponse = await fetch('https://localhost:7147/api/user/verify-email-attribute', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ code: verificationCode })
      });

      const verifyData = await verifyResponse.json();

      if (!verifyResponse.ok) {
        throw new Error(verifyData.message || "Mã xác thực không đúng");
      }

      // Bước 2: Update email trong database
      const updateResponse = await fetch('https://localhost:7147/api/user/UpdateEmail', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ newEmail })
      });

      const updateData = await updateResponse.json();

      if (!updateResponse.ok) {
        throw new Error(updateData.message || 'Không thể cập nhật email');
      }

      setSuccess("Đổi email thành công!");
      
      // Redirect về settings sau 2 giây
      setTimeout(() => {
        navigate('/setting');
      }, 2000);

    } catch (err) {
      console.error("Error verifying code:", err);
      setError(err.message || "Không thể xác thực. Vui lòng thử lại");
    } finally {
      setLoading(false);
    }
  };

  // Gửi lại code
  const handleResendCode = async () => {
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error("Vui lòng đăng nhập lại");
      }

      const response = await fetch('https://localhost:7147/api/user/send-email-code', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ newEmail })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Không thể gửi lại mã");
      }

      setSuccess("Mã xác thực mới đã được gửi!");
    } catch (err) {
      console.error("Error resending code:", err);
      setError(err.message || "Không thể gửi lại mã. Vui lòng thử lại");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="change-email-page">
      <div className="change-email-header">
        <button className="back-btn" onClick={() => navigate(-1)}>
          <FaArrowLeft size={18} /> Quay lại
        </button>
        <h2>Đổi địa chỉ email</h2>
      </div>

      <div className="change-email-container">
        {step === 1 ? (
          // Bước 1: Nhập email mới
          <form onSubmit={handleSendCode} className="email-form">
            <div className="form-icon">
              <FaEnvelope size={48} />
            </div>
            
            <p className="form-description">
              Nhập địa chỉ email mới của bạn. Chúng tôi sẽ gửi mã xác thực đến email này.
            </p>

            <div className="input-group">
              <label>Email mới</label>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="example@email.com"
                required
                disabled={loading}
              />
            </div>

            {error && <div className="error-message">{error}</div>}
            {success && <div className="success-message">{success}</div>}

            <button 
              type="submit" 
              className="submit-btn"
              disabled={loading}
            >
              {loading ? "Đang gửi..." : "Gửi mã xác thực"}
            </button>
          </form>
        ) : (
          // Bước 2: Nhập mã xác thực
          <form onSubmit={handleVerifyCode} className="verification-form">
            <div className="form-icon success">
              <FaCheckCircle size={48} />
            </div>
            
            <p className="form-description">
              Mã xác thực đã được gửi tới <strong>{newEmail}</strong>
            </p>

            <div className="input-group">
              <label>Mã xác thực (6 số)</label>
              <input
                type="text"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                maxLength="6"
                required
                disabled={loading}
                className="code-input"
              />
            </div>

            {error && <div className="error-message">{error}</div>}
            {success && <div className="success-message">{success}</div>}

            <button 
              type="submit" 
              className="submit-btn"
              disabled={loading}
            >
              {loading ? "Đang xác thực..." : "Xác nhận"}
            </button>

            <button 
              type="button"
              onClick={handleResendCode}
              className="resend-btn"
              disabled={loading}
            >
              Gửi lại mã
            </button>

            <button 
              type="button"
              onClick={() => setStep(1)}
              className="change-email-btn"
              disabled={loading}
            >
              Thay đổi email
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ChangeEmail;
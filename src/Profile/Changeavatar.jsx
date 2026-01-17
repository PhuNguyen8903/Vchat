// src/Profile/ChangeEmail.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchAuthSession, updateUserAttribute, confirmUserAttribute } from '@aws-amplify/auth';
import "./changeemail.css";

export default function ChangeEmail() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: nhập email, 2: nhập code
  const [newEmail, setNewEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Bước 1: Gửi yêu cầu đổi email
  const handleSendCode = async () => {
    if (!newEmail) {
      setError("Vui lòng nhập email");
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      setError("Email không hợp lệ");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Gửi yêu cầu đổi email tới Cognito
      await updateUserAttribute({
        userAttribute: {
          attributeKey: 'email',
          value: newEmail
        }
      });

      alert("Mã xác thực đã được gửi tới email mới!");
      setStep(2); // Chuyển sang bước nhập code
    } catch (err) {
      console.error("Error sending code:", err);
      if (err.message.includes("AliasExistsException")) {
        setError("Email này đã được sử dụng bởi tài khoản khác");
      } else if (err.message.includes("LimitExceededException")) {
        setError("Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau");
      } else {
        setError(err.message || "Không thể gửi mã xác thực. Vui lòng thử lại");
      }
    } finally {
      setLoading(false);
    }
  };

  // Bước 2: Xác thực code và cập nhật email
  const handleVerifyCode = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      setError("Vui lòng nhập mã xác thực 6 số");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Xác thực code với Cognito
      await confirmUserAttribute({
        userAttributeKey: 'email',
        confirmationCode: verificationCode
      });

      // Cập nhật email trong database backend
      const { tokens } = await fetchAuthSession();
      if (!tokens?.accessToken) {
        throw new Error("Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.");
      }

      const token = tokens.accessToken.toString();
      const response = await fetch('https://localhost:7147/api/user/UpdateEmail', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ newEmail })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Không thể cập nhật email trong database');
      }

      alert("Đổi email thành công!");
      navigate('/setting');

    } catch (err) {
      console.error("Error verifying code:", err);
      if (err.message.includes("CodeMismatchException")) {
        setError("Mã xác thực không đúng");
      } else if (err.message.includes("ExpiredCodeException")) {
        setError("Mã xác thực đã hết hạn. Vui lòng gửi lại");
      } else {
        setError(err.message || "Không thể xác thực. Vui lòng thử lại");
      }
    } finally {
      setLoading(false);
    }
  };

  // Gửi lại code
  const handleResendCode = async () => {
    setError("");
    setLoading(true);

    try {
      await updateUserAttribute({
        userAttribute: {
          attributeKey: 'email',
          value: newEmail
        }
      });
      alert("Mã xác thực mới đã được gửi!");
    } catch (err) {
      setError("Không thể gửi lại mã. Vui lòng thử lại");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="change-email-page">
      <h2>Đổi Email</h2>
      {step === 1 ? (
        <div className="email-form">
          <div className="input-group">
            <label>Email mới</label>
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="example@email.com"
              disabled={loading}
            />
          </div>
          {error && <div className="error-message">{error}</div>}
          <button 
            className="save-btn"
            onClick={handleSendCode}
            disabled={loading}
          >
            {loading ? "Đang gửi..." : "Gửi mã xác thực"}
          </button>

          <button 
            className="cancel-btn" 
            onClick={() => navigate(-1)}
            disabled={loading}
          >
            Hủy
          </button>
        </div>
      ) : (
        <div className="verification-form">
          <p className="info-text">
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
              disabled={loading}
              className="code-input"
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button 
            className="save-btn"
            onClick={handleVerifyCode}
            disabled={loading}
          >
            {loading ? "Đang xác thực..." : "Xác nhận"}
          </button>

          <button 
            className="resend-btn"
            onClick={handleResendCode}
            disabled={loading}
          >
            Gửi lại mã
          </button>

          <button 
            className="cancel-btn"
            onClick={() => setStep(1)}
            disabled={loading}
          >
            Thay đổi email
          </button>
        </div>
      )}
    </div>
  );
}
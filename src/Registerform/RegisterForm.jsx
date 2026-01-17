import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signUp } from "aws-amplify/auth";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";
import "./RegisterForm.css";

const RegisterForm = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [showModal, setShowModal] = useState(false);

const handleRegister = async (e) => {
  e.preventDefault();
  try {
    const res = await fetch("https://localhost:7147/api/user/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        UserName: username,
        Password: password,
        Email: email,
        Phonenumber: phone
      })
    });

    const data = await res.json();
    
    // LOG ĐỂ XEM CHI TIẾT LỖI
    console.log("Response status:", res.status);
    console.log("Response data:", data);

    if (res.ok) {
      setShowModal(true);
    } else if (res.status === 400) {
      // Hiển thị chi tiết lỗi validation nếu có
      const errorMsg = data.errors 
        ? Object.values(data.errors).flat().join(", ")
        : data.message || "Đăng ký thất bại, vui lòng thử lại.";
      setMessage(errorMsg);
    } else {
      setMessage(data.message || "Có lỗi xảy ra trong quá trình đăng ký.");
    }
  } catch (err) {
    console.error("Error:", err);
    setMessage("Lỗi kết nối server: " + err.message);
  }
};

  const handleOk = () => {
    setShowModal(false);
    navigate("/confirm", { state: { username } });
  };

  return (
    <div className="register-container">
      <div className="wrapper-register">
        <form onSubmit={handleRegister}>
          <h1>Register</h1>

          <div className="input-box">
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="input-box">
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="input-box">
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="input-box">
            <PhoneInput
              placeholder="Phone number"
              value={phone}
              onChange={setPhone}
              defaultCountry="VN"
              countryCallingCodeEditable={false}
              required
            />
          </div>

          <button className="RegisterBtn" type="submit">
            Register
          </button>
          {message && <p className="message error">{message}</p>}
        </form>
      </div>

      {/* Modal thông báo */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>Đăng ký thành công </h2>
            <p>
              Bạn đã đăng ký thành công. Vui lòng kiểm tra email để xác thực tài
              khoản.
            </p>
            <button onClick={handleOk}>OK</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default RegisterForm;

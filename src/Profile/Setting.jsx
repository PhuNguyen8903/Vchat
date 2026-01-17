import React from "react";
import { FaArrowLeft, FaLock, FaPhone, FaEnvelope, FaUserCircle } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import "./set.css";

const Setting = () => {
  const navigate = useNavigate();

  const goChangepass = () => {
    navigate("/changepassword");
  }
  const Changepass = () => {
    navigate("/changeemail");
  }
  const changeavatar = () =>{
    navigate("/Changeavatar");
  }
  return (
    <div className="setting-page">
      <div className="setting-header">
        <button className="back-btn" onClick={() => navigate(-1)}>
          <FaArrowLeft size={18} /> Quay lại
        </button>
        <h2>Cài đặt tài khoản</h2>
      </div>

      <div className="setting-options">
        <div className="setting-item" onClick={goChangepass}>
          <FaLock className="icon" />
          <div className="info">
            <h3>Đổi mật khẩu</h3>
            <p>Thay đổi mật khẩu đăng nhập của bạn</p>
          </div>
        </div>
        
        <div className="setting-item" onClick={Changepass}>
          <FaEnvelope className="icon" />
          <div className="info">
            <h3>Đổi email</h3>
            <p>Thay đổi địa chỉ email của bạn</p>
          </div>
        </div>

        <div className="setting-item" onClick={(changeavatar)}>
          <FaUserCircle className="icon" />
          <div className="info">
            <h3>Đổi avatar</h3>
            <p>Tải ảnh đại diện mới cho tài khoản</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Setting;

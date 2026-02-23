import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import authApi from "../services/authApi";

const layout = {
  minHeight: "100vh",
  width: "100%",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  backgroundColor: "#f5eee6",
  padding: "20px",
};
const card = {
  width: "100%",
  maxWidth: "400px",
  background: "white",
  borderRadius: "12px",
  padding: "30px",
  boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
  textAlign: "center",
};
const inputStyle = {
  width: "100%",
  padding: "12px",
  fontSize: "14px",
  borderRadius: "8px",
  border: "1px solid #6f4e37",
  marginBottom: "12px",
  boxSizing: "border-box",
};
const labelStyle = { display: "block", marginBottom: "4px", fontSize: "14px", fontWeight: 500, color: "#4b3a2a", textAlign: "left" };
const btn = {
  width: "100%",
  padding: "12px",
  fontSize: "16px",
  fontWeight: "600",
  background: "#6f4e37",
  color: "white",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
  marginTop: "8px",
};

function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token");
  const userId = searchParams.get("userId");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    try {
      await authApi.resetPassword({ token, userId, newPassword });
      setMessage("Password reset successful! Redirecting to login...");
      setTimeout(() => navigate("/auth/login"), 2000);
    } catch (err) {
      setError(err.message || "Invalid or expired link. Request a new reset.");
    } finally {
      setLoading(false);
    }
  };

  if (!token || !userId) {
    return (
      <div style={layout}>
        <div style={card}>
          <h2 style={{ fontSize: "24px", fontWeight: 600, marginBottom: "15px", color: "#4b3a2a" }}>Invalid Link</h2>
          <p style={{ fontSize: "14px", color: "#6f4e37", marginBottom: "25px" }}>
            The password reset link is invalid or has expired. Please request a new one from the login page.
          </p>
          <button type="button" style={btn} onClick={() => navigate("/auth/login")}>
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={layout}>
      <div style={card}>
        <h2 style={{ fontSize: "24px", fontWeight: 600, marginBottom: "10px", color: "#4b3a2a" }}>Reset Password</h2>
        <p style={{ fontSize: "14px", color: "#6f4e37", marginBottom: "20px" }}>Enter your new password below.</p>

        {error && (
          <div style={{ background: "#fef2f2", color: "#b91c1c", padding: "12px", borderRadius: "8px", marginBottom: "15px", fontSize: "14px" }}>
            {error}
          </div>
        )}
        {message && (
          <div style={{ background: "#dcfce7", color: "#166534", padding: "12px", borderRadius: "8px", marginBottom: "15px", fontSize: "14px" }}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "15px", textAlign: "left" }}>
          <label style={labelStyle}>New Password</label>
          <input
            type="password"
            placeholder="Enter new password (min 8 characters)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            style={inputStyle}
            disabled={loading}
          />
          <label style={labelStyle}>Confirm Password</label>
          <input
            type="password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            style={inputStyle}
            disabled={loading}
          />
          <button type="submit" style={btn} disabled={loading}>
            {loading ? "Resetting..." : "Reset Password"}
          </button>
        </form>

        <p style={{ fontSize: "13px", color: "#666", marginTop: "20px" }}>
          <span style={{ color: "#6f4e37", cursor: "pointer", textDecoration: "underline" }} onClick={() => navigate("/auth/login")}>
            Back to Sign in
          </span>
        </p>
      </div>
    </div>
  );
}

export default ResetPassword;

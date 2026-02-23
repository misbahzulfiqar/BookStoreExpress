import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import authApi from "../services/authApi";

function Signup() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");
    if (!name.trim()) {
      setError("Full name is required");
      return;
    }
    if (!email.trim()) {
      setError("Email is required");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    setLoading(true);
    try {
      const username = (email.split("@")[0] || name.replace(/\s/g, "") || "user")
        .toLowerCase()
        .slice(0, 30);
      await authApi.register({
        fullName: name.trim(),
        email: email.trim(),
        username,
        password,
      });
      setSuccessMessage("Account created! Redirecting to login...");
      setTimeout(() => navigate("/auth/login"), 2000);
    } catch (err) {
      setError(err.message || "Sign up failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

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
    padding: "32px",
    boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
  };
  const title = { fontSize: "24px", fontWeight: 600, marginBottom: "8px", color: "#4b3a2a" };
  const subtitle = { fontSize: "14px", color: "#6f4e37", marginBottom: "20px" };
  const link = { color: "#2563eb", cursor: "pointer", textDecoration: "underline" };
  const inputStyle = {
    width: "100%",
    padding: "12px",
    fontSize: "14px",
    borderRadius: "8px",
    border: "1px solid #6f4e37",
    marginBottom: "12px",
    boxSizing: "border-box",
  };
  const labelStyle = { display: "block", marginBottom: "4px", fontSize: "14px", fontWeight: 500, color: "#4b3a2a" };
  const btn = {
    width: "100%",
    padding: "12px",
    fontSize: "16px",
    fontWeight: 600,
    background: "#6f4e37",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    marginTop: "8px",
  };
  const errStyle = { color: "#dc2626", fontSize: "14px", marginBottom: "12px" };
  const successStyle = { background: "#dcfce7", color: "#166534", padding: "12px", borderRadius: "8px", fontSize: "14px", marginBottom: "12px" };

  return (
    <div style={layout}>
      <div style={card}>
        <h2 style={title}>Create Account</h2>
        <p style={subtitle}>
          Already have an account?{" "}
          <span style={link} onClick={() => navigate("/auth/login")} role="button" onKeyDown={(e) => e.key === "Enter" && navigate("/auth/login")} tabIndex={0}>
            Sign In
          </span>
        </p>

        {error && <div style={errStyle}>{error}</div>}
        {successMessage && <div style={successStyle}>{successMessage}</div>}

        <form onSubmit={handleSubmit}>
          <label style={labelStyle}>Full Name</label>
          <input
            type="text"
            placeholder="Enter your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={inputStyle}
            disabled={loading}
          />
          <label style={labelStyle}>Email</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={inputStyle}
            disabled={loading}
          />
          <label style={labelStyle}>Password (min 8 characters)</label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={inputStyle}
            disabled={loading}
          />
          <button type="submit" style={btn} disabled={loading}>
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p style={{ fontSize: "12px", marginTop: "16px", color: "#6b7280" }}>
          After signing up you can log in and upload PDFs. Verification email can be sent from your account settings.
        </p>
      </div>
    </div>
  );
}

export default Signup;

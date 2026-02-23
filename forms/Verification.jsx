import React, { useState, useEffect } from "react";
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

function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState("verifying");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const token = searchParams.get("token");
    const userId = searchParams.get("userId");

    if (!userId || !token) {
      setStatus("error");
      setMessage("Invalid verification link. Please request a new verification email.");
      return;
    }

    authApi
      .verifyEmail(token, userId)
      .then(() => {
        setStatus("success");
        setMessage("Your email has been verified successfully!");
        setTimeout(() => navigate("/auth/login"), 3000);
      })
      .catch((err) => {
        setStatus("error");
        setMessage(err.message || "Verification failed. Please request a new verification email.");
      });
  }, [searchParams, navigate]);

  return (
    <div style={layout}>
      <div style={card}>
        <h2 style={{ fontSize: "24px", fontWeight: 600, marginBottom: "20px", color: "#4b3a2a" }}>Email Verification</h2>

        {status === "verifying" && (
          <div style={{ padding: "20px" }}>
            <p>Verifying your email...</p>
            <div style={{ border: "4px solid #e5e7eb", borderTopColor: "#6f4e37", borderRadius: "50%", width: "40px", height: "40px", margin: "16px auto", animation: "spin 0.8s linear infinite" }} />
          </div>
        )}

        {status === "success" && (
          <div>
            <div style={{ fontSize: "48px", color: "#16a34a", marginBottom: "20px" }}>✓</div>
            <p style={{ marginBottom: "20px" }}>{message}</p>
            <p style={{ fontSize: "14px", color: "#666" }}>Redirecting to login...</p>
          </div>
        )}

        {status === "error" && (
          <div>
            <div style={{ fontSize: "48px", color: "#dc2626", marginBottom: "20px" }}>✗</div>
            <p style={{ marginBottom: "20px" }}>{message}</p>
            <button
              type="button"
              style={{
                padding: "12px 24px",
                fontSize: "16px",
                fontWeight: "600",
                backgroundColor: "#6f4e37",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
              }}
              onClick={() => navigate("/auth/login")}
            >
              Go to Login
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default VerifyEmail;

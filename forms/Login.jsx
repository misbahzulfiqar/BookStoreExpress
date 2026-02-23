import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login as authLogin } from "../store/authSlices";
import Button from "../components/button";
import Input from "../components/input";
import { useDispatch } from "react-redux";
import { useForm } from "react-hook-form";
import authApi from "../services/authApi";
//for forgot password

function Login() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { register, handleSubmit } = useForm();
  const [error, setError] = useState("");

  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [isResetting, setIsResetting] = useState(false);
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetStep, setResetStep] = useState(1); // 1: request, 2: verify token, 3: set new password
  const [resetLink, setResetLink] = useState("");
  const [resetUserId, setResetUserId] = useState("");

  const login = async (data) => {
    setError("");
    try {
      const result = await authApi.login({ email: data.email, password: data.password });
      if (result?.user) {
        dispatch(authLogin(result.user));
        navigate("/");
      } else {
        setError("Invalid response from server");
      }
    } catch (err) {
      setError(err.message || "Login failed");
    }
  };

  // Step 1: Request password reset
  const handleForgotPassword = async () => {
    if (!resetEmail) {
      setError("Please enter your email address");
      return;
    }
    setError("");
    setResetMessage("");
    setIsResetting(true);
    try {
      const data = await authApi.requestPasswordReset(resetEmail);
      const url = data?.resetUrl;
      if (url) {
        try {
          const u = new URL(url);
          setResetToken(u.searchParams.get("token") || "");
          setResetUserId(u.searchParams.get("userId") || "");
        } catch (_) {}
        setResetLink(url);
      }
      setResetMessage(
        data?.message || "If an account exists, you will receive reset instructions. " +
        (url ? "You can use the link below to reset your password now." : "")
      );
      setResetStep(2);
    } catch (err) {
      setError(err.message || "Failed to send reset email.");
    } finally {
      setIsResetting(false);
    }
  };

  // Step 2: Verify reset token
  const verifyResetToken = () => {
    if (!resetToken) {
      setError("Please enter the reset token from your email");
      return;
    }
    setError("");
    setResetStep(3);
  };

  // Step 3: Set new password - only used if we had token/userId in state (e.g. from manual entry)
  const setNewPasswordHandler = async () => {
    if (!newPassword) {
      setError("Please enter a new password");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (!resetToken || !resetUserId) {
      setError("Use the reset link from the email to set your new password.");
      return;
    }
    setError("");
    setIsResetting(true);
    try {
      await authApi.resetPassword({ token: resetToken, userId: resetUserId, newPassword });
      setResetMessage("Password reset successful! Redirecting to login...");
      setTimeout(() => {
        setIsForgotPassword(false);
        setResetStep(1);
        setResetEmail("");
        setResetToken("");
        setResetUserId("");
        setNewPassword("");
        setConfirmPassword("");
        setResetMessage("");
        navigate("/auth/login");
      }, 2000);
    } catch (err) {
      setError(err.message || "Invalid or expired reset token.");
      setResetStep(1);
    } finally {
      setIsResetting(false);
    }
  };

  // Reset the flow
  const resetForgotPassword = () => {
    setIsForgotPassword(false);
    setResetStep(1);
    setResetEmail("");
    setResetToken("");
    setResetLink("");
    setNewPassword("");
    setConfirmPassword("");
    setResetMessage("");
    setError("");
  };

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#e9e2da",
      }}
    >
      {/* Blurred overlay */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          backdropFilter: "blur(4px)",
          backgroundColor: "rgba(0,0,0,0.05)",
          zIndex: 1,
        }}
      ></div>

      {/* Center Login Card */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          width: "100%",
          maxWidth: "360px",
          borderRadius: "12px",
          padding: "30px",
          boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
          textAlign: "center",
          backgroundColor: "White",
        }}
      >
        {!isForgotPassword ? (
          <>
            <h2
              style={{
                fontSize: "24px",
                fontWeight: "600",
                marginBottom: "10px",
                color: "var(--dark-color)",
              }}
            >
              Sign in
            </h2>
            <p
              style={{
                fontSize: "14px",
                color: "var(--dark-color)",
                marginBottom: "18px",
              }}
            >
              Don&apos;t have an account?
              <Link
                to="/auth/signup"
                style={{
                  color: "var(--black)",
                  textDecoration: "underline",
                  marginLeft: "4px",
                }}
              >
                Sign Up
              </Link>
            </p>
            {error && (
              <p
                style={{
                  color: "#ff4d4f",
                  fontSize: "14px",
                  marginBottom: "15px",
                }}
              >
                {error}
              </p>
            )}

            <form
              onSubmit={handleSubmit(login)}
              style={{ display: "flex", flexDirection: "column", gap: "12px" }}
            >
              <Input
                label="Email"
                placeholder="Enter your email"
                type="email"
                style={{
                  padding: "10px",
                  fontSize: "14px",
                  borderRadius: "8px",
                  border: `1px solid var(--dark-color)`,
                  color: "var(--black)",
                  backgroundColor: "white",
                }}
                {...register("email", {
                  required: true,
                  validate: {
                    matchPatern: (value) =>
                      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(
                        value
                      ) || "Invalid email",
                  },
                })}
              />
              <Input
                label="Password"
                type="password"
                placeholder="Enter your password"
                style={{
                  padding: "10px",
                  fontSize: "14px",
                  borderRadius: "8px",
                  border: `1px solid var(--dark-color)`,
                  color: "var(--black)",
                  backgroundColor: "white",
                }}
                {...register("password", { required: true })}
              />

              {/* Forgot Password Link */}
              <p
                style={{
                  textAlign: "right",
                  marginTop: "-5px",
                  marginBottom: "5px",
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsForgotPassword(true)}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--dark-color)",
                    fontSize: "13px",
                    textDecoration: "underline",
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  Forgot password?
                </button>
              </p>

              <Button
                type="submit"
                style={{
                  padding: "12px",
                  fontSize: "16px",
                  fontWeight: "600",
                  backgroundColor: "var(--dark-color)",
                  color: "white",
                  borderRadius: "8px",
                  cursor: "pointer",
                  boxShadow: "0 3px 8px rgba(0,0,0,0.12)",
                }}
              >
                Sign in
              </Button>
            </form>
          </>
        ) : (
          <>
            <h2
              style={{
                fontSize: "24px",
                fontWeight: "600",
                marginBottom: "10px",
                color: "var(--dark-color)",
              }}
            >
              Reset Password
            </h2>
            <p
              style={{
                fontSize: "14px",
                color: "var(--dark-color)",
                marginBottom: "18px",
              }}
            >
              Enter your email to receive reset instructions
            </p>

            {resetMessage && (
              <p
                style={{
                  color: "#28a745",
                  fontSize: "14px",
                  marginBottom: "15px",
                  padding: "10px",
                  backgroundColor: "#d4edda",
                  borderRadius: "6px",
                }}
              >
                {resetMessage}
              </p>
            )}
            {error && (
              <p
                style={{
                  color: "#ff4d4f",
                  fontSize: "14px",
                  marginBottom: "15px",
                }}
              >
                {error}
              </p>
            )}

            {/* Step 1: Request reset email */}
            {resetStep === 1 && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                <Input
                  label="Email"
                  placeholder="Enter your registered email"
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  style={{
                    padding: "10px",
                    fontSize: "14px",
                    borderRadius: "8px",
                    border: `1px solid var(--dark-color)`,
                    color: "var(--black)",
                    backgroundColor: "white",
                  }}
                />
                <div
                  style={{ display: "flex", gap: "10px", marginTop: "10px" }}
                >
                  <Button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={isResetting}
                    style={{
                      flex: 1,
                      padding: "12px",
                      fontSize: "16px",
                      fontWeight: "600",
                      backgroundColor: "var(--dark-color)",
                      color: "white",
                      borderRadius: "8px",
                      cursor: isResetting ? "not-allowed" : "pointer",
                      opacity: isResetting ? 0.7 : 1,
                      boxShadow: "0 3px 8px rgba(0,0,0,0.12)",
                    }}
                  >
                    {isResetting ? "Sending..." : "Send Reset Link"}
                  </Button>
                  <Button
                    type="button"
                    onClick={resetForgotPassword}
                    style={{
                      flex: 1,
                      padding: "12px",
                      fontSize: "16px",
                      fontWeight: "600",
                      backgroundColor: "#6c757d",
                      color: "white",
                      borderRadius: "8px",
                      cursor: "pointer",
                      boxShadow: "0 3px 8px rgba(0,0,0,0.12)",
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            {/* Step 2: Show reset link and option to set password here */}
            {resetStep === 2 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <p style={{ fontSize: "13px", color: "#666", marginBottom: "10px" }}>
                  {resetMessage}
                </p>
                {resetLink && (
                  <a
                    href={resetLink}
                    style={{
                      fontSize: "13px",
                      color: "#2563eb",
                      wordBreak: "break-all",
                      marginBottom: "8px",
                    }}
                  >
                    Open reset password page
                  </a>
                )}
                <div style={{ display: "flex", gap: "10px", marginTop: "10px", flexWrap: "wrap" }}>
                  {resetToken && resetUserId ? (
                    <button
                      type="button"
                      onClick={() => setResetStep(3)}
                      style={{
                        flex: 1,
                        padding: "12px",
                        fontSize: "16px",
                        fontWeight: "600",
                        backgroundColor: "var(--dark-color)",
                        color: "white",
                        borderRadius: "8px",
                        cursor: "pointer",
                        border: "none",
                      }}
                    >
                      Set new password here
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={resetForgotPassword}
                    style={{
                      flex: 1,
                      padding: "12px",
                      fontSize: "16px",
                      fontWeight: "600",
                      backgroundColor: "#6c757d",
                      color: "white",
                      borderRadius: "8px",
                      cursor: "pointer",
                      border: "none",
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Set new password */}
            {resetStep === 3 && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                <Input
                  label="New Password"
                  placeholder="Enter new password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  style={{
                    padding: "10px",
                    fontSize: "14px",
                    borderRadius: "8px",
                    border: `1px solid var(--dark-color)`,
                    color: "var(--black)",
                    backgroundColor: "white",
                  }}
                />
                <Input
                  label="Confirm Password"
                  placeholder="Confirm new password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  style={{
                    padding: "10px",
                    fontSize: "14px",
                    borderRadius: "8px",
                    border: `1px solid var(--dark-color)`,
                    color: "var(--black)",
                    backgroundColor: "white",
                  }}
                />
                <div
                  style={{ display: "flex", gap: "10px", marginTop: "10px" }}
                >
                  <Button
                    type="button"
                    onClick={setNewPasswordHandler}
                    disabled={isResetting}
                    style={{
                      flex: 1,
                      padding: "12px",
                      fontSize: "16px",
                      fontWeight: "600",
                      backgroundColor: "var(--dark-color)",
                      color: "white",
                      borderRadius: "8px",
                      cursor: isResetting ? "not-allowed" : "pointer",
                      opacity: isResetting ? 0.7 : 1,
                      boxShadow: "0 3px 8px rgba(0,0,0,0.12)",
                    }}
                  >
                    {isResetting ? "Resetting..." : "Reset Password"}
                  </Button>
                  <Button
                    type="button"
                    onClick={() => setResetStep(2)}
                    style={{
                      flex: 1,
                      padding: "12px",
                      fontSize: "16px",
                      fontWeight: "600",
                      backgroundColor: "#6c757d",
                      color: "white",
                      borderRadius: "8px",
                      cursor: "pointer",
                      boxShadow: "0 3px 8px rgba(0,0,0,0.12)",
                    }}
                  >
                    Back
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default Login;

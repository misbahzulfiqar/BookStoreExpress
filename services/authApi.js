/**
 * Auth API – login, register, logout, getCurrentUser
 * Uses backend at VITE_API_URL with cookies (credentials: 'include')
 */

const raw = import.meta.env.VITE_API_URL || "http://localhost:8000";
const API_BASE = raw.startsWith("http") ? raw : raw.startsWith(":") ? `http://localhost${raw}` : `http://${raw}`;

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  let res;
  try {
    res = await fetch(url, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });
  } catch (err) {
    if (err.message === "Failed to fetch" || err.cause?.name === "TypeError") {
      throw new Error(
        `Cannot reach the server. Make sure the backend is running (npm run server) at ${API_BASE}`
      );
    }
    throw err;
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = body?.message || body?.error || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return body.data !== undefined ? body.data : body;
}

async function requestMultipart(endpoint, formData, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      body: formData,
      credentials: "include",
      ...options,
      headers: options.headers || {},
    });
  } catch (err) {
    if (err.message === "Failed to fetch" || err.cause?.name === "TypeError") {
      throw new Error(
        `Cannot reach the server. Make sure the backend is running (npm run server) at ${API_BASE}`
      );
    }
    throw err;
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = body?.message || body?.error || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return body.data !== undefined ? body.data : body;
}

export const authApi = {
  async login({ email, password }) {
    const data = await request("/api/v1/users/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    return data;
  },

  async register({ fullName, email, username, password, avatarFile, coverImageFile }) {
    if (avatarFile || coverImageFile) {
      const formData = new FormData();
      formData.append("fullName", fullName);
      formData.append("email", email);
      formData.append("username", username);
      formData.append("password", password);
      if (avatarFile) formData.append("avatar", avatarFile);
      if (coverImageFile) formData.append("coverImage", coverImageFile);
      return requestMultipart("/api/v1/users/register", formData);
    }
    const data = await request("/api/v1/users/register-json", {
      method: "POST",
      body: JSON.stringify({ fullName, email, username, password }),
    });
    return data;
  },

  async logout() {
    return request("/api/v1/users/logout", { method: "POST" });
  },

  async getCurrentUser() {
    return request("/api/v1/users/current-user");
  },

  async requestPasswordReset(email) {
    return request("/api/v1/users/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  async resetPassword({ token, userId, newPassword }) {
    return request("/api/v1/users/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, userId, newPassword }),
    });
  },

  async verifyEmail(token, userId) {
    const params = new URLSearchParams({ token, userId });
    return request(`/api/v1/users/verify-email?${params}`);
  },

  async sendVerificationEmail() {
    return request("/api/v1/users/send-verification-email", { method: "POST" });
  },
};

export default authApi;

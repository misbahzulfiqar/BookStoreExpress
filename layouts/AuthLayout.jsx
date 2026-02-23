import React from "react";
import { Outlet } from "react-router-dom";
import "./applayout/styles/styles.css";

const AuthLayout = () => {
  return (
    <div
      className="w-full min-h-screen flex justify-center items-center"
      style={{ backgroundColor: "#f5eee6" }}
    >
      <Outlet />
    </div>
  );
};

export default AuthLayout;

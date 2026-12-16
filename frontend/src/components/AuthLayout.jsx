import { Outlet, useLocation } from "react-router-dom";
import loginBg from "../assets/bg-login.webp";
import registerBg from "../assets/bg-register.webp";

export default function AuthLayout() {
  const { pathname } = useLocation();

  const isRegister = pathname === "/register";

  return (
    <div
      className={`auth-layout ${
        isRegister ? "auth-register" : "auth-login"
      }`}
    >
      {/* Animated image panel */}
      <aside className="auth-image-panel hidden lg:flex">

        {/* Login background */}
        <div
          className={`auth-background ${
            !isRegister ? "auth-background-active" : ""
          }`}
          style={{
            backgroundImage: `url(${loginBg})`,
          }}
        />

        {/* Register background */}
        <div
          className={`auth-background ${
            isRegister ? "auth-background-active" : ""
          }`}
          style={{
            backgroundImage: `url(${registerBg})`,
          }}
        />

        {/* Dark overlay */}
        <div className="absolute inset-0 bg-black/60" />

        {/* Image panel content */}
        <div
          key={isRegister ? "register" : "login"}
          className="auth-image-content relative z-10 max-w-xl px-10 text-center text-white"
        >
          <p className="text-xs uppercase tracking-[0.3em] text-white/90 mb-6">
            Made for memorable occasions
          </p>

          <h2 className="font-heading text-4xl xl:text-5xl font-semibold leading-tight mb-5 text-balance">
            {isRegister
              ? "Every celebration begins with something delicious."
              : "Good food. Great memories."}
          </h2>

          <p className="text-base xl:text-lg leading-relaxed text-white/90">
            {isRegister
              ? "Discover delicious menus and make your special occasions unforgettable."
              : "Thoughtfully prepared food for the moments that matter most."}
          </p>
        </div>
      </aside>

      {/* Animated form panel */}
      <section className="auth-form-panel">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </section>
    </div>
  );
}
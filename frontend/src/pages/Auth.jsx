import { useEffect, useState } from "react";
import logo from "../assets/logo2.png";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";

export default function Auth({ onLoginSuccess }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [isLogin, setIsLogin] = useState(true);

  // Initialize mode from query param and update on navigation
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const mode = params.get('mode');
    if (mode === 'register') setIsLogin(false);
    else if (mode === 'login') setIsLogin(true);
  }, [location.search]);

  const [loginData, setLoginData] = useState({
    username: "",
    password: "",
  });

  const [loginErrors, setLoginErrors] = useState({
    username: "",
    password: "",
  });

  const [registerData, setRegisterData] = useState({
    username: "",
    email: "",
    password: "",
    confirm_password: "",
  });

  const [registerErrors, setRegisterErrors] = useState({
    username: "",
    email: "",
    password: "",
    confirm_password: "",
  });

  // Validation helpers
  const isEmail = (value) => {
    const emailRegex = /^[\w.!#$%&'*+/=?`{|}~^-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
    return emailRegex.test(String(value).toLowerCase());
  };

  const isStrongPassword = (value) => {
    // min 8, upper, lower, number, special
    const strongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
    return strongRegex.test(value);
  };

  const isValidUsername = (value) => {
    // 3-20 chars, letters, numbers, underscore, dot, hyphen; must start with letter/number
    const userRegex = /^[A-Za-z0-9][A-Za-z0-9._-]{2,19}$/;
    return userRegex.test(value);
  };

  const handleLoginChange = (e) => {
    setLoginData({ ...loginData, [e.target.name]: e.target.value });
    // Clear field-specific error on change
    if (loginErrors[e.target.name]) {
      setLoginErrors({ ...loginErrors, [e.target.name]: "" });
    }
  };

  const handleRegisterChange = (e) => {
    setRegisterData({ ...registerData, [e.target.name]: e.target.value });
    // Clear field-specific error on change
    if (registerErrors[e.target.name]) {
      setRegisterErrors({ ...registerErrors, [e.target.name]: "" });
    }
  };

  const validateLogin = () => {
    const errs = { username: "", password: "" };
    if (!loginData.username.trim()) {
      errs.username = "Username or email is required";
    }
    if (!loginData.password) {
      errs.password = "Password is required";
    }
    return errs;
  };

  const validateRegister = () => {
    const errs = { username: "", email: "", password: "", confirm_password: "" };
    if (!registerData.username.trim()) {
      errs.username = "Username is required";
    } else if (!isValidUsername(registerData.username.trim())) {
      errs.username = "3-20 chars. Letters, numbers, . _ - allowed";
    }

    if (!registerData.email.trim()) {
      errs.email = "Email is required";
    } else if (!isEmail(registerData.email.trim())) {
      errs.email = "Enter a valid email address";
    }

    if (!registerData.password) {
      errs.password = "Password is required";
    } else if (!isStrongPassword(registerData.password)) {
      errs.password = "Min 8 chars with upper, lower, number, special";
    }

    if (!registerData.confirm_password) {
      errs.confirm_password = "Please confirm your password";
    } else if (registerData.password !== registerData.confirm_password) {
      errs.confirm_password = "Passwords do not match";
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isLogin) {
      const errs = validateLogin();
      const hasErrors = Object.values(errs).some(Boolean);
      if (hasErrors) {
        setLoginErrors(errs);
        return;
      }
      try {
        const res = await axios.post("http://127.0.0.1:8000/api/login/", loginData);
        toast.success('Login Successfully')
        const { access, refresh, role, username } = res.data;

        localStorage.setItem("access", access);
        localStorage.setItem("refresh", refresh);
        localStorage.setItem("role", role);
        localStorage.setItem("username", username);
        localStorage.setItem("user_id", res.data.user_id || "1");

        onLoginSuccess(role);
        navigate(`/${role}-dashboard`);
      } catch (err) {
        toast.error("Invalid username/email or password");
      }
    } else {
      const errs = validateRegister();
      const hasErrors = Object.values(errs).some(Boolean);
      if (hasErrors) {
        setRegisterErrors(errs);
        return;
      }
      try {
        await axios.post("http://127.0.0.1:8000/api/register/", {
          username: registerData.username,
          email: registerData.email,
          password: registerData.password,
          confirm_password: registerData.confirm_password,
          role: "user",
        });

        toast.success("Account created successfully!");
        setRegisterData({
          username: "",
          email: "",
          password: "",
          confirm_password: "",
        });
        setRegisterErrors({ username: "", email: "", password: "", confirm_password: "" });
        setIsLogin(true);
      } catch (err) {
        if (err.response?.data) {
          const errors = err.response.data;
          const firstError = Object.values(errors)[0][0]; 
          toast.error(firstError);
        } else {
          toast.error("Registration failed. Try again.");
        }
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-900 to-zinc-950 text-white">
      {/* Fixed Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-black/70 backdrop-blur border-b border-gray-800">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <button onClick={() => navigate('/')} className="flex items-center gap-2">
            <img src={logo} alt="Moona" className="w-8 h-8 rounded-full" />
            <span className="text-xl font-bold">Moona</span>
          </button>
          <div />
        </div>
      </header>

      <div className="flex items-center justify-center pt-28 pb-10 px-4">
      <form
        onSubmit={handleSubmit}
        className="
          w-full
          sm:max-w-sm
          md:max-w-md
          lg:max-w-md
          px-6 sm:px-8 md:px-10
          py-8 sm:py-10 md:py-12
          rounded-lg shadow-md
          bg-black text-white text-center
        "
      >
        <img src={logo} alt="Logo" className="mx-auto mb-4 w-20 sm:w-24 rounded-full" />

        

        <h1 className="text-2xl sm:text-3xl text-center font-bold my-5">
          {isLogin ? "Log in to Moona" : "Create Account"}
        </h1>
        
        <div className="text-start">
          <label htmlFor="myusername" className="font-bold">Username</label>
          <input
            type="text"
            name="username"
            id="myusername"
            value={isLogin ? loginData.username : registerData.username}
            onChange={isLogin ? handleLoginChange : handleRegisterChange}
            placeholder={isLogin ? "Username or Email" : "Username"}
            className={`w-full p-2 border rounded focus:border-white hover:border-white outline-none mb-1 bg-inherit mt-1 ${
              (isLogin ? loginErrors.username : registerErrors.username)
                ? 'border-red-500'
                : 'border-[#7d7c7c]'
            }`}
          />
          {(isLogin ? loginErrors.username : registerErrors.username) && (
            <p className="text-red-500 text-sm mb-3">{(isLogin ? loginErrors.username : registerErrors.username)}</p>
          )}
        </div>

        {!isLogin && (
          <div className="text-start">
            <label htmlFor="useremail" className="font-bold">Email</label>
            <input
              type="email"
              name="email"
              id="useremail"
              value={registerData.email}
              onChange={handleRegisterChange}
              placeholder="Email"
              className={`w-full p-2 border rounded focus:border-white hover:border-white outline-none mb-1 bg-inherit mt-1 ${
                registerErrors.email ? 'border-red-500' : 'border-[#7d7c7c]'
              }`}
            />
            {registerErrors.email && (
              <p className="text-red-500 text-sm mb-3">{registerErrors.email}</p>
            )}
          </div>
        )}

        <div className="text-start">
          <label htmlFor="userpassword" className="font-bold">Password</label>
          <input
            type="password"
            name="password"
            id="userpassword"
            value={isLogin ? loginData.password : registerData.password}
            onChange={isLogin ? handleLoginChange : handleRegisterChange}
            placeholder="Password"
            className={`w-full p-2 mb-1 border rounded focus:border-white hover:border-white outline-none bg-inherit mt-1 ${
              (isLogin ? loginErrors.password : registerErrors.password)
                ? 'border-red-500'
                : 'border-[#7d7c7c]'
            }`}
          />
          {(isLogin ? loginErrors.password : registerErrors.password) && (
            <p className="text-red-500 text-sm mb-3">{(isLogin ? loginErrors.password : registerErrors.password)}</p>
          )}
        </div>

        
        {!isLogin && (
          <div className="text-start">
            <label htmlFor="cpassword" className="font-bold">Confirm Password</label>
            <input
              type="password"
              name="confirm_password"
              id="cpassword"
              value={registerData.confirm_password}
              onChange={handleRegisterChange}
              placeholder="Re-enter your password"
              className={`w-full p-2 mb-1 border rounded focus:border-white hover:border-white outline-none bg-inherit mt-1 ${
                registerErrors.confirm_password ? 'border-red-500' : 'border-[#7d7c7c]'
              }`}
            />
            {registerErrors.confirm_password && (
              <p className="text-red-500 text-sm mb-3">{registerErrors.confirm_password}</p>
            )}
          </div>
        )}
        <button
          type="submit"
          className="w-full bg-[#1ed760] text-[black] font-bold py-2 hover:scale-105 my-3 rounded-full"
        >
          {isLogin ? "Login" : "Create Account"}
        </button>

        <p className="text-[#b5b5b5] font-bold my-5">
          {isLogin ? (
            <>
              Don’t have an account?{" "}
              <span
                onClick={() => setIsLogin(false)}
                className="text-white cursor-pointer underline hover:text-[#1ed760]"
              >
                Create Account
              </span>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <span
                onClick={() => setIsLogin(true)}
                className="text-white cursor-pointer underline hover:text-[#1ed760]"
              >
                Login
              </span>
            </>
          )}
        </p>
      </form>
      </div>
    </div>
  );
}

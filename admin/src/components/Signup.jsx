import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import axios from "axios";
import { toast } from "react-toastify";
import signupImage from "../assets/SignupImage.png";
import { Url, config } from "../Url";
import "../styles/Signup.css";

const Signup = () => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSignup = async (event) => {
    event.preventDefault();
    setError("");

    if (!localStorage.getItem("token")) {
      setError("Sign in as an administrator before creating another admin account.");
      return;
    }
    if (!acceptedTerms) {
      setError("Please accept the terms and conditions.");
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${Url}/user/admin`, { username, email, password }, config);
      toast.success("Admin account created successfully.");
      navigate("/dashboard", { state: { adminCreated: true } });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to create the admin account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-container">
      <div className="signup-box">
        <div className="signup-image">
          <img src={signupImage} alt="Admin account setup" />
        </div>
        <div className="signup-form">
          <h2>Create Admin</h2>
          <p className="subtitle">An existing administrator must be signed in.</p>
          <form onSubmit={handleSignup}>
            <div className="form-group">
              <input type="text" placeholder="Username" value={username} onChange={(event) => setUsername(event.target.value)} required />
            </div>
            <div className="form-group">
              <input type="email" placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            </div>
            <div className="form-group password-group">
              <input type={showPassword ? "text" : "password"} placeholder="Password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} required />
              <button type="button" className="toggle-password" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((visible) => !visible)}>
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
            <div className="terms-group">
              <input type="checkbox" id="terms" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} />
              <label htmlFor="terms">I accept the terms and conditions</label>
            </div>
            {error && <p className="error-message" role="alert">{error}</p>}
            <button type="submit" disabled={loading || !acceptedTerms}>
              {loading ? "Creating..." : "Create Admin"}
            </button>
          </form>
          <div className="navigation-link">
            <p><Link to="/login">Back to Login</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signup;

 
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../utils/supabase/client";

export default function RegisterPage() {
  const router = useRouter();
  const [referralCode, setReferralCode] = useState("");

useEffect(() => {
  const params = new URLSearchParams(window.location.search);
  setReferralCode(params.get("ref") || "");
}, []);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }

    let cleanPhone = phone.replace(/[\s()-]/g, "");

    if (/^0\d{9}$/.test(cleanPhone)) {
      cleanPhone = "+233" + cleanPhone.substring(1);
    } else if (/^233\d{9}$/.test(cleanPhone)) {
      cleanPhone = "+" + cleanPhone;
    }

    if (!/^\+[1-9]\d{7,14}$/.test(cleanPhone)) {
      setError("Enter a valid phone number, e.g. 0241234567.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

try {
  const supabase = createClient();

  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: {
      data: {
        full_name: fullName.trim(),
        phone: cleanPhone,
        referral_code: referralCode,
      },
    },
  });

  if (error) {
    setError(error.message);
    return;
  }

      if (!data.session) {
  setError(
    "Your account was created, but no login session was returned. Please try logging in."
  );
  return;
}

// Notify SHOPPA administrator about the new investor
try {
  const notificationResponse = await fetch(
    "/api/admin/notify-new-investor",
    {
      method: "POST",
    }
  );

  if (!notificationResponse.ok) {
    console.error("New investor notification could not be sent.");
  }
} catch (notificationError) {
  console.error("Notification request failed:", notificationError);
}

router.push("/dashboard");
router.refresh();
    } catch {
      setError("Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 20,
      background: "#f1f5fb"
    }}>
      <form onSubmit={handleRegister} style={{
        background: "white",
        padding: 32,
        borderRadius: 16,
        width: "100%",
        maxWidth: 440,
        boxShadow: "0 8px 30px rgba(0,0,0,0.06)"
      }}>
        <h1 style={{
          color: "#1769e0",
          fontSize: 30,
          fontWeight: 800,
          marginBottom: 8
        }}>
          SHOPPA
        </h1>

        <h2 style={{ marginBottom: 8 }}>
          Create your investor account
        </h2>

        <p style={{
          color: "#64748b",
          marginBottom: 25,
          fontSize: 14
        }}>
          Enter your details to get started.
        </p>

        <label>Full name</label>
        <input
          required
          value={fullName}
          onChange={e => setFullName(e.target.value)}
          placeholder="Enter your full name"
          style={inputStyle}
        />

        <label>Phone number</label>
        <input
          required
          type="tel"
          value={phone}
          onChange={e => setPhone(e.target.value)}
          placeholder="0241234567"
          style={inputStyle}
        />

        <label>Email address</label>
        <input
          required
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="Enter your email address"
          style={inputStyle}
        />

        <label>Password</label>
        <input
          required
          type="password"
          minLength={8}
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="At least 8 characters"
          style={inputStyle}
        />

        <label>Confirm password</label>
        <input
          required
          type="password"
          value={confirmPassword}
          onChange={e => setConfirmPassword(e.target.value)}
          placeholder="Enter password again"
          style={inputStyle}
        />

        {error && (
          <p style={{
            color: "#dc2626",
            background: "#fef2f2",
            padding: 12,
            borderRadius: 8,
            fontSize: 13,
            marginBottom: 16
          }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            padding: 15,
            background: "#1769e0",
            color: "white",
            border: "none",
            borderRadius: 9,
            fontWeight: 700,
            marginTop: 12,
            opacity: loading ? 0.7 : 1
          }}
        >
          {loading ? "Creating account..." : "Create Account"}
        </button>

        <p style={{
          textAlign: "center",
          marginTop: 22,
          fontSize: 14,
          color: "#64748b"
        }}>
          Already registered?{" "}
          <a href="/login" style={{
            color: "#1769e0",
            fontWeight: 700
          }}>
            Login
          </a>
        </p>
      </form>
    </main>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: 13,
  border: "1px solid #dbe1ea",
  borderRadius: 8,
  marginTop: 7,
  marginBottom: 18,
  display: "block",
  outline: "none"
};

 
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../utils/supabase/client";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        setError("Incorrect email address or password.");
        return;
      }

             const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setError("Unable to verify your account. Please try again.");
        return;
      }

      const { data: adminRecord, error: adminError } = await supabase
        .from("admin_users")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();

      if (adminError) {
        setError("Unable to verify account access. Please try again.");
        return;
      }

      router.push(adminRecord?.role === "admin" ? "/admin" : "/dashboard");
      router.refresh();
    } catch {
      setError("Login failed. Please try again.");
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
      <form onSubmit={handleLogin} style={{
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
          marginBottom: 20
        }}>
          SHOPPA
        </h1>

        <h2 style={{ marginBottom: 8 }}>
          Welcome Back
        </h2>

        <p style={{
          color: "#64748b",
          fontSize: 14,
          marginBottom: 25
        }}>
          Login to your SHOPPA account.
        </p>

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
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="Enter your password"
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
          {loading ? "Logging in..." : "Login"}
        </button>

        <p style={{
          textAlign: "center",
          marginTop: 22,
          fontSize: 14,
          color: "#64748b"
        }}>
          Don't have an account?{" "}
          <a href="/register" style={{
            color: "#1769e0",
            fontWeight: 700
          }}>
            Register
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
  display: "block"
};

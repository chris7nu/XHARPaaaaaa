
import Link from "next/link";

export default function Home() {
  return (
    <main style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #eef4ff, #f8fafc)",
      display: "flex",
      flexDirection: "column",
      fontFamily: "Arial, sans-serif"
    }}>
      <header style={{
        padding: "24px 7%",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        background: "white",
        borderBottom: "1px solid #e5e7eb"
      }}>
        <h1 style={{
          color: "#1769e0",
          fontSize: "28px",
          fontWeight: 800
        }}>
          SHOPPA
        </h1>

        <Link href="/login" style={{
          color: "#1769e0",
          fontWeight: 600
        }}>
          Login
        </Link>
      </header>

      <section style={{
        flex: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "60px 20px"
      }}>
        <div style={{
          background: "white",
          maxWidth: "700px",
          width: "100%",
          padding: "55px 30px",
          borderRadius: "20px",
          textAlign: "center",
          boxShadow: "0 12px 40px rgba(0,0,0,0.06)"
        }}>
          <p style={{
            color: "#1769e0",
            fontWeight: 700,
            marginBottom: "18px"
          }}>
            WELCOME TO SHOPPA
          </p>

          <h2 style={{
            fontSize: "clamp(32px, 6vw, 48px)",
            color: "#172033",
            lineHeight: 1.15,
            marginBottom: "20px"
          }}>
            Your Business. Your Account. Your Convenience.
          </h2>

          <p style={{
            color: "#64748b",
            fontSize: "16px",
            lineHeight: 1.8,
            marginBottom: "32px"
          }}>
            Access your account, manage your packages,
            track your transactions and stay updated
            with your activities.
          </p>

          <div style={{
            display: "flex",
            flexDirection: "column",
            gap: "14px",
            maxWidth: "300px",
            margin: "auto"
          }}>
            <Link href="/register" style={{
              background: "#1769e0",
              color: "white",
              padding: "16px",
              borderRadius: "10px",
              fontWeight: 700
            }}>
              Create Account
            </Link>

            <Link href="/login" style={{
              border: "1px solid #1769e0",
              color: "#1769e0",
              padding: "16px",
              borderRadius: "10px",
              fontWeight: 700
            }}>
              Login to Your Account
            </Link>
          </div>
        </div>
      </section>

      <footer style={{
        padding: "22px",
        textAlign: "center",
        color: "#64748b",
        fontSize: "13px"
      }}>
        © {new Date().getFullYear()} SHOPPA. All rights reserved.
      </footer>
    </main>
  );
}

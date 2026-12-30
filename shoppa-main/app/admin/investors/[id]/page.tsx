
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "../../../../utils/supabase/client";

type Investor = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  created_at: string;
};

type Wallet = {
  deposit_balance: number;
  promotional_balance: number;
  withdrawable_balance: number;
};

export default function InvestorProfilePage() {
  const params = useParams();
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const investorId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [investor, setInvestor] = useState<Investor | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [investments, setInvestments] = useState<any[]>([]);
  const [deposits, setDeposits] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [referrals, setReferrals] = useState<any[]>([]);

  useEffect(() => {
    async function loadProfile() {
      const { data: userData } = await supabase.auth.getUser();

      if (!userData.user) {
        router.replace("/login");
        return;
      }

      const { data: isAdmin, error: adminError } =
        await supabase.rpc("is_shoppa_admin");

      if (adminError || !isAdmin) {
        router.replace("/dashboard");
        return;
      }

      const results = await Promise.all([
        supabase.from("profiles")
          .select("id,full_name,email,phone,created_at")
          .eq("id", investorId)
          .single(),

        supabase.from("wallets")
          .select("deposit_balance,promotional_balance,withdrawable_balance")
          .eq("user_id", investorId)
          .single(),

        supabase.from("investments")
          .select("*")
          .eq("user_id", investorId)
          .order("created_at", { ascending: false }),

        supabase.from("deposit_requests")
          .select("*")
          .eq("user_id", investorId)
          .order("created_at", { ascending: false }),

        supabase.from("withdrawal_requests")
          .select("*")
          .eq("user_id", investorId)
          .order("created_at", { ascending: false }),

        supabase.from("referrals")
          .select("*")
          .eq("referrer_id", investorId)
          .order("created_at", { ascending: false }),
      ]);

      const [
        profileResult,
        walletResult,
        investmentResult,
        depositResult,
        withdrawalResult,
        referralResult,
      ] = results;

      if (profileResult.error) {
        setError(profileResult.error.message);
        setLoading(false);
        return;
      }

      setInvestor(profileResult.data);
      setWallet(walletResult.data);
      setInvestments(investmentResult.data ?? []);
      setDeposits(depositResult.data ?? []);
      setWithdrawals(withdrawalResult.data ?? []);
      setReferrals(referralResult.data ?? []);

      const otherError =
        investmentResult.error ||
        depositResult.error ||
        withdrawalResult.error ||
        referralResult.error ||
        (walletResult.error?.code !== "PGRST116"
          ? walletResult.error
          : null);

      if (otherError) {
        setError(otherError.message);
      }

      setLoading(false);
    }

    loadProfile();
  }, [investorId, router, supabase]);

  const money = (amount: number | string | null | undefined) =>
    `GH₵ ${Number(amount ?? 0).toFixed(2)}`;

  const date = (value: string) =>
    new Date(value).toLocaleDateString();

  function sectionTitle(title: string, count: number) {
    return (
      <h2 style={{ color: "#172554", fontSize: 20, marginBottom: 15 }}>
        {title} ({count})
      </h2>
    );
  }

  function historyTable(
    title: string,
    rows: any[],
    columns: { label: string; value: (row: any) => string }[]
  ) {
    return (
      <section style={panel}>
        {sectionTitle(title, rows.length)}

        {rows.length === 0 ? (
          <p style={{ color: "#64748b" }}>No records available yet.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 550 }}>
              <thead>
                <tr>
                  {columns.map((column) => (
                    <th key={column.label} style={th}>
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={row.id ?? index}>
                    {columns.map((column) => (
                      <td key={column.label} style={td}>
                        {column.value(row)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  }

  if (loading) {
    return <main style={{ padding: 30 }}>Loading investor profile...</main>;
  }

  if (error || !investor) {
    return (
      <main style={{ padding: 30 }}>
        <p style={{ color: "#dc2626" }}>
          {error || "Investor profile not found."}
        </p>
        <button onClick={() => router.push("/admin")}>Back to Admin</button>
      </main>
    );
  }

  const panel = {
    background: "white",
    padding: 22,
    borderRadius: 12,
    border: "1px solid #e2e8f0",
    marginBottom: 22,
  };

  const th = {
    padding: 12,
    textAlign: "left" as const,
    background: "#f8fafc",
    color: "#475569",
    borderBottom: "1px solid #e2e8f0",
    fontSize: 13,
  };

  const td = {
    padding: 12,
    borderBottom: "1px solid #e2e8f0",
    color: "#334155",
    fontSize: 14,
  };

  return (
    <main style={{ minHeight: "100vh", background: "#f1f5f9", padding: 20 }}>
      <div style={{ maxWidth: 1150, margin: "auto" }}>
        <button
          onClick={() => router.push("/admin")}
          style={{
            padding: "11px 18px",
            border: "none",
            borderRadius: 8,
            background: "#1d4ed8",
            color: "white",
            cursor: "pointer",
            marginBottom: 22,
          }}
        >
          ← Back to Admin
        </button>

        <div style={panel}>
          <h1 style={{ color: "#172554", fontSize: 26 }}>
            Investor Profile
          </h1>

          <h2 style={{ marginTop: 20, fontSize: 22 }}>
            {investor.full_name}
          </h2>

          <p style={{ color: "#64748b", marginTop: 8 }}>
            {investor.email || "No email"}
          </p>

          <p style={{ color: "#64748b", marginTop: 5 }}>
            {investor.phone || "No phone number"}
          </p>

          <p style={{ color: "#64748b", marginTop: 5 }}>
            Registered: {date(investor.created_at)}
          </p>

          <p style={{ color: "#64748b", fontSize: 12, marginTop: 12 }}>
            Investor ID: {investor.id}
          </p>
        </div>

        <h2 style={{ color: "#172554", marginBottom: 15 }}>
          Wallet Overview
        </h2>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))",
          gap: 15,
          marginBottom: 25,
        }}>
          {[
            ["Deposit Wallet", wallet?.deposit_balance],
            ["Promotional Wallet", wallet?.promotional_balance],
            ["Withdrawable Balance", wallet?.withdrawable_balance],
          ].map(([title, amount]) => (
            <div key={String(title)} style={panel}>
              <p style={{ color: "#64748b" }}>{title}</p>
              <h2 style={{ color: "#172554", fontSize: 24, marginTop: 12 }}>
                {money(amount as number)}
              </h2>
            </div>
          ))}
        </div>

        {historyTable("Investment History", investments, [
          { label: "Package", value: r => r.package_name || "—" },
          { label: "Principal", value: r => money(r.principal) },
          { label: "Status", value: r => r.status },
          { label: "Start Date", value: r => date(r.start_date || r.created_at) },
          { label: "Maturity", value: r => r.maturity_date ? date(r.maturity_date) : "—" },
        ])}

        {historyTable("Deposit History", deposits, [
          { label: "Amount", value: r => money(r.amount) },
          { label: "Method", value: r => r.payment_method || "—" },
          { label: "Status", value: r => r.status },
          { label: "Date", value: r => date(r.created_at) },
        ])}

        {historyTable("Withdrawal History", withdrawals, [
          { label: "Requested", value: r => money(r.requested_amount) },
          { label: "Fee", value: r => money(r.fee_amount) },
          { label: "Net Amount", value: r => money(r.net_amount) },
          { label: "Status", value: r => r.status },
          { label: "Date", value: r => date(r.created_at) },
        ])}

        {historyTable("Referral Activity", referrals, [
          { label: "Referred Investor ID", value: r => r.referred_user_id },
          { label: "Commission", value: r => money(r.commission_amount) },
          { label: "Status", value: r => r.status },
          { label: "Date", value: r => date(r.created_at) },
        ])}
      </div>
    </main>
  );
}

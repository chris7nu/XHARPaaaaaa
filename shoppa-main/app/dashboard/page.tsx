 "use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../utils/supabase/client";

export default function DashboardPage() {
  const router = useRouter();
  const supabase = createClient();

  const [name, setName] = useState("Investor");
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("Overview");
  const [packagesList, setPackagesList] = useState<any[]>([]);
 const [investmentsList, setInvestmentsList] = useState<any[]>([]);
 const [purchaseLoading, setPurchaseLoading] = useState(false);
const [purchasingPackageId, setPurchasingPackageId] = useState("");
const [purchaseMessage, setPurchaseMessage] = useState("");
 const [purchaseBalance, setPurchaseBalance] = useState(0);
const [withdrawableBalance, setWithdrawableBalance] = useState(0);
 const [activeSlide, setActiveSlide] = useState(0);

const slideImages = [
  "/shoppa-slide-1.jpg",
  "/shoppa-slide-2.jpg",
  "/shoppa-slide-3.jpg",
  "/shoppa-slide-4.jpg",
  "/shoppa-slide-5.jpg",
  "/shoppa-slide-6.jpg",
];

useEffect(() => {
  const timer = setInterval(() => {
    setActiveSlide((current) => (current + 1) % slideImages.length);
  }, 5000);

  return () => clearInterval(timer);
}, []);

const [withdrawalAmount, setWithdrawalAmount] = useState("");
const [paymentMethod, setPaymentMethod] = useState("Mobile Money");
const [paymentDetails, setPaymentDetails] = useState("");
const [withdrawalMessage, setWithdrawalMessage] = useState("");
const [withdrawalLoading, setWithdrawalLoading] = useState(false);
 const [withdrawalHistory, setWithdrawalHistory] = useState<any[]>([]);
 const [referralCode, setReferralCode] = useState("");
const [referralsList, setReferralsList] = useState<any[]>([]);
 const [transactionsList, setTransactionsList] = useState<any[]>([]);
 const [depositAmount, setDepositAmount] = useState("");
const [depositMessage, setDepositMessage] = useState("");
const [depositLoading, setDepositLoading] = useState(false);
const [pendingDepositId, setPendingDepositId] = useState("");

 
async function purchasePackage(packageId: string) {
  if (purchaseLoading) return;

  const pkg = packagesList.find((item) => item.id === packageId);

  if (!pkg) {
    setPurchaseMessage("Investment package not found.");
    return;
  }

  const confirmed = window.confirm(
    `Confirm purchase of ${pkg.package_name} for GH₵${Number(pkg.amount).toFixed(2)}?\n\n` +
    `Duration: ${pkg.duration_days} days\n` +
     `Daily return: 15%\n` +
`Total projected return: GH₵${(Number(pkg.amount) * 0.15 * 90).toFixed(2)}\n\n` +
    `Your investment starts immediately after confirmation.`
  );

  if (!confirmed) return;

  setPurchaseLoading(true);
  setPurchasingPackageId(packageId);
  setPurchaseMessage("");

  const { data, error } = await supabase.rpc(
    "purchase_shoppa_investment",
    { p_package_id: packageId }
  );

  setPurchaseLoading(false);
  setPurchasingPackageId("");

  if (error) {
    setPurchaseMessage(error.message);
    return;
  }

  if (!data?.success) {
    setPurchaseMessage("Purchase could not be completed.");
    return;
  }

  setPurchaseBalance(Number(data.remaining_purchase_balance));
  setWithdrawableBalance(Number(data.remaining_withdrawable_balance));
 const { data: userData } = await supabase.auth.getUser();

if (userData.user) {
    const { data: investments, error: investmentsError } = await supabase
  .from("investments")
  .select("id, package_name, principal, daily_rate, duration_days, start_date, maturity_date, total_returns, status, last_dividend_hour, dividends_paid")
  .eq("user_id", data.user.id)
  .order("created_at", { ascending: false });

if (investmentsError) {
  console.error("Investment history error:", investmentsError.message);
} else {
  setInvestmentsList(investments || []);
}

     setPurchaseMessage(
    `Success! Your ${data.package_name} investment is now active. ` +
    `Total return at maturity: GH₵${Number(data.total_returns).toFixed(2)}.`
  );
}
}

useEffect(() => {
  async function loadUser() {
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
      router.replace("/login");
      return;
    }

    setName(data.user.user_metadata?.full_name || "Investor");

    const { data: packages } = await supabase
      .from("investment_packages")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    setPackagesList(packages || []);

    const { data: investments, error: investmentsError } = await supabase
      .from("investments")
      .select("id, package_name, principal, daily_rate, duration_days, start_date, maturity_date, total_returns, status, last_dividend_hour, dividends_paid")
      .eq("user_id", data.user.id)
      .order("created_at", { ascending: false });

    if (investmentsError) {
      console.error("Investment history error:", investmentsError.message);
    } else {
      setInvestmentsList(investments || []);
    }

    const { data: wallet, error: walletError } = await supabase
      .from("wallets")
      .select("purchase_balance, withdrawable_balance")
      .eq("user_id", data.user.id)
      .single();

    if (walletError) {
      console.error("Wallet loading error:", walletError.message);
    } else if (wallet) {
      setPurchaseBalance(Number(wallet.purchase_balance || 0));
      setWithdrawableBalance(Number(wallet.withdrawable_balance || 0));
    }

    const { data: withdrawals, error: withdrawalsError } = await supabase
      .from("withdrawal_requests")
      .select("id, requested_amount, fee_amount, net_amount, status, payment_method, created_at")
      .eq("user_id", data.user.id)
      .order("created_at", { ascending: false });

    if (withdrawalsError) {
      console.error("Withdrawal history error:", withdrawalsError.message);
    } else {
      setWithdrawalHistory(withdrawals || []);
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("referral_code")
      .eq("id", data.user.id)
      .single();

    if (profileError) {
      console.error("Referral code loading error:", profileError.message);
    } else {
      setReferralCode(profile?.referral_code || "");
    }

    const { data: referrals, error: referralsError } = await supabase
      .from("referrals")
      .select("id, referred_user_id, first_purchase_amount, commission_amount, status, created_at")
      .eq("referrer_id", data.user.id)
      .order("created_at", { ascending: false });

    if (referralsError) {
      console.error("Referral history error:", referralsError.message);
    } else {
      setReferralsList(referrals || []);
    }

    const { data: transactions, error: transactionsError } = await supabase
      .from("transactions")
      .select("*")
      .eq("user_id", data.user.id)
      .order("created_at", { ascending: false })
      .limit(10);

    if (transactionsError) {
      console.error("Transaction loading error:", transactionsError.message);
    } else {
      setTransactionsList(transactions || []);
    }

    setLoading(false);
  }

  loadUser();

  const refreshInterval = setInterval(() => {
    loadUser();
  }, 60000);

  return () => {
    clearInterval(refreshInterval);
  };
}, [router]);

  async function logout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }
 async function submitWithdrawal() {
  setWithdrawalMessage("");

  const amount = Number(withdrawalAmount);

  if (!Number.isFinite(amount) || amount < 50) {
    setWithdrawalMessage("Minimum withdrawal is GH₵50.");
    return;
  }

  if (amount > withdrawableBalance) {
    setWithdrawalMessage("Insufficient withdrawable balance.");
    return;
  }

  if (!paymentDetails.trim()) {
    setWithdrawalMessage("Enter your Mobile Money number and account name.");
    return;
  }

  setWithdrawalLoading(true);

  const { data, error } = await supabase.rpc(
    "submit_shoppa_withdrawal",
    {
      p_requested_amount: amount,
      p_payment_method: paymentMethod,
      p_payment_details: paymentDetails.trim(),
    }
  );

  setWithdrawalLoading(false);

  if (error) {
    setWithdrawalMessage(error.message);
    return;
  }

  try {
  const notificationResponse = await fetch(
    "/api/admin/notify-new-withdrawal",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        withdrawalId: data.request_id,
      }),
    }
  );

  if (!notificationResponse.ok) {
    console.error("Withdrawal notification could not be sent.");
  }
} catch (notificationError) {
  console.error("Withdrawal notification failed:", notificationError);
}
  setWithdrawableBalance(Number(data.remaining_balance));
  setWithdrawalHistory((previous) => [
  {
    id: data.request_id,
    requested_amount: amount,
    fee_amount: Number(data.fee_amount),
    net_amount: Number(data.net_amount),
    status: "pending",
    payment_method: paymentMethod,
    created_at: new Date().toISOString(),
  },
  ...previous,
]);
  setWithdrawalAmount("");
  setPaymentDetails("");

  setWithdrawalMessage(
    `Withdrawal request submitted. Fee: GH₵${Number(data.fee_amount).toFixed(2)}. You will receive GH₵${Number(data.net_amount).toFixed(2)}.`
  );
}
 
 
async function submitDeposit() {
  setDepositMessage("");

  const amount = Number(depositAmount);

  if (!Number.isFinite(amount) || amount <= 0) {
    setDepositMessage("Enter a valid deposit amount.");
    return;
  }

  setDepositLoading(true);

  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError || !authData.user) {
    setDepositLoading(false);
    setDepositMessage("Please log in again.");
    return;
  }

  const { data, error } = await supabase
    .from("deposit_requests")
    .insert({
      user_id: authData.user.id,
      amount,
      payment_method: "Xharp",
      status: "pending",
    })
    .select("id")
    .single();

  setDepositLoading(false);

  if (error) {
    setDepositMessage(error.message);
    return;
  }

  setPendingDepositId(data.id);
 try {
  const notificationResponse = await fetch(
    "/api/admin/notify-new-deposit",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        depositId: data.id,
      }),
    }
  );

  if (!notificationResponse.ok) {
    console.error("Deposit notification could not be sent.");
  }
} catch (notificationError) {
  console.error("Deposit notification failed:", notificationError);
}

  window.location.href = "https://www.usexharp.io/pay/make-payment";
}

  const menu = [
    "Overview",
    "My Investments",
    "Wallet",
    "Referrals",
    "Transactions",
    "Notifications",
  ];

  if (loading) {
    return <main style={{ padding: 40 }}>Loading dashboard...</main>;
  }

  return (
    <main style={{
  minHeight: "100vh",
  background: "#eef2f8",
  padding: "16px",
  fontSize: 14,
}}>
      <div style={{
  maxWidth: 1100,
  margin: "auto",
  width: "100%",
}}>
        <header style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 30,
        }}>
          <div>
  <h1 style={{
    fontSize: 24,
    color: "#172554",
    fontWeight: 800,
    letterSpacing: 1,
  }}>
    SHOPPA
  </h1>

  <p style={{
    color: "#64748b",
    fontSize: 12,
    marginTop: 2,
  }}>
    Investor Dashboard
  </p>
</div>

          <button onClick={logout} style={{
            padding: "10px 18px",
            border: "1px solid #ddd",
            borderRadius: 8,
            background: "white",
            cursor: "pointer",
          }}>
            Logout
          </button>
        </header>

       {activeTab === "Overview" && (
  <>
       <h2 style={{
  fontSize: 19,
  color: "#1e293b",
  fontWeight: 700,
}}>
  Welcome, {name}
</h2>

<p style={{
  color: "#64748b",
  marginTop: 5,
  fontSize: 13,
}}>
  Here's an overview of your SHOPPA account.
</p>
       
        {/* SHOPPA Shopping Image Slider */}
        <div style={{
          position: "relative",
          width: "100%",
          height: 240,
          overflow: "hidden",
          borderRadius: 16,
          marginBottom: 28,
          background: "#e2e8f0",
          boxShadow: "0 4px 15px rgba(0,0,0,0.10)",
        }}>
          <img
            src={slideImages[activeSlide]}
            alt="SHOPPA shopping experience"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />

          <div style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(transparent, rgba(0,0,0,0.55))",
          }} />

          <div style={{
            position: "absolute",
            bottom: 35,
            left: 25,
            color: "white",
          }}>
            <h2 style={{
  fontSize: 19,
  fontWeight: 800,
}}>
  Welcome to SHOPPA
</h2>

<p style={{
  marginTop: 4,
  fontSize: 12,
}}>
  Your shopping experience starts here.
</p>
</div>
         
<button
  onClick={() =>
    setActiveSlide((activeSlide - 1 + slideImages.length) % slideImages.length)
  }
  style={{
    position: "absolute",
    left: 10,
    top: "45%",
    border: "none",
    borderRadius: "50%",
    width: 32,
    height: 32,
    background: "rgba(255,255,255,0.9)",
    cursor: "pointer",
    fontSize: 18,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  }}
>
  ‹
</button>

<button
  onClick={() =>
    setActiveSlide((activeSlide + 1) % slideImages.length)
  }
  style={{
    position: "absolute",
    right: 10,
    top: "45%",
    border: "none",
    borderRadius: "50%",
    width: 32,
    height: 32,
    background: "rgba(255,255,255,0.9)",
    cursor: "pointer",
    fontSize: 18,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  }}
>
  ›
</button>
        
          <div style={{
            position: "absolute",
            bottom: 12,
            right: 20,
            display: "flex",
            gap: 7,
          }}>
            {slideImages.map((_, index) => (
              <button
                key={index}
                onClick={() => setActiveSlide(index)}
                style={{
                  width: activeSlide === index ? 22 : 9,
                  height: 9,
                  borderRadius: 10,
                  border: "none",
                  background: activeSlide === index ? "white" : "rgba(255,255,255,0.55)",
                  cursor: "pointer",
                }}
              />
            ))}
          </div>
                </div>
      </>
     )}

       {activeTab === "Overview" && (
  <a
    href="https://t.me/shoppainvestment"
    target="_blank"
    rel="noopener noreferrer"
    style={{
      display: "block",
      margin: "18px 0 24px",
      padding: "16px",
      borderRadius: 14,
      background: "linear-gradient(135deg, #229ED9, #0877B9)",
      color: "#ffffff",
      textAlign: "center",
      textDecoration: "none",
      fontWeight: 800,
      fontSize: 14,
      boxShadow: "0 5px 14px rgba(8,119,185,0.25)",
    }}
  >
    ✈️ JOIN THE OFFICIAL SHOPPA TELEGRAM COMMUNITY
  </a>
)}
       
        {activeTab === "Overview" ? (
          <section>
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: 18,
            }}>
               {[
                 [
                  "Total Wallet Balance",
                  `GH₵ ${(Number(purchaseBalance || 0) + Number(withdrawableBalance || 0)).toFixed(2)}`
                 ],
                 [
                  "Active Investments",
                   String(investmentsList.filter(i => i.status === "active").length)
                 ],
                 [
                  "Accumulated Returns",
                  `GH₵ ${investmentsList.reduce((sum, i) => sum + Number(i.dividends_paid || 0), 0).toFixed(2)}`
                 ],
                 [
                  "Referral Earnings",
                  `GH₵ ${referralsList.filter(r => r.status === "approved").reduce((sum, r) => sum + Number(r.commission_amount || 0), 0).toFixed(2)}`
                 ],
              ].map(([title, value]) => (
                <div key={title} style={{
                  background: "white",
                  padding: 16,
                  borderRadius: 14,
                  boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
                  border: "1px solid #e2e8f0",
                }}>
                  <p style={{ color: "#64748b", fontSize: 14 }}>{title}</p>
                  <h3 style={{
                    fontSize: 25,
                    marginTop: 12,
                    color: "#172554",
                  }}>{value}</h3>
                </div>
              ))}
            </div>

            <div style={{
              background: "white",
              padding: 25,
              borderRadius: 12,
              marginTop: 22,
              border: "1px solid #e2e8f0",
            }}>
              <h3 style={{ color: "#172554", fontSize: 19 }}>
                Recent Activity
              </h3>
              {transactionsList.length === 0 ? (
  <p style={{ color: "#64748b", marginTop: 12, fontSize: 13 }}>
    No transactions yet. Your recent activities will appear here.
  </p>
) : (
  <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
    {transactionsList.map((transaction) => (
      <div key={transaction.id} style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
        padding: 12,
        background: "#f8fafc",
        borderRadius: 10,
        border: "1px solid #e2e8f0",
      }}>
        <div>
          <strong style={{ color: "#172554", fontSize: 13 }}>
            {transaction.description || transaction.transaction_type}
          </strong>
          <p style={{ color: "#64748b", fontSize: 11, marginTop: 5 }}>
            {new Date(transaction.created_at).toLocaleString()}
          </p>
          <p style={{ color: "#64748b", fontSize: 11, marginTop: 3 }}>
            {transaction.status}
          </p>
        </div>

        <strong style={{
          color: transaction.transaction_type === "withdrawal"
            ? "#dc2626"
            : "#16a34a",
          fontSize: 14,
          whiteSpace: "nowrap",
        }}>
          GH₵ {Number(transaction.amount || 0).toFixed(2)}
        </strong>
      </div>
    ))}
  </div>
)}
            </div>
          </section>
         
) : activeTab === "My Investments" ? (
  <section>
   <h3 style={{
  fontSize: 22,
  color: "#172554",
  marginBottom: 20,
}}>
  My Active Investments
</h3>

{investmentsList.filter((investment) => investment.status === "active").length === 0 ? (
  <p style={{ color: "#64748b", marginBottom: 25 }}>
    You have no active investments yet.
  </p>
) : (
  <div style={{
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
    gap: 20,
    marginBottom: 30,
  }}>
     
{investmentsList
  .filter((investment) => investment.status === "active")
  .map((investment) => {
    const principal = Number(investment.principal);
    const dailyRate = Number(investment.daily_rate);
    const totalHours = Number(investment.duration_days) * 24;

    const elapsedHours = Math.min(
      totalHours,
      Math.max(
        0,
        Math.floor(
          (Date.now() - new Date(investment.start_date).getTime()) /
            (1000 * 60 * 60)
        )
      )
    );

    const remainingHours = Math.max(0, totalHours - elapsedHours);
    const progress = totalHours > 0
      ? (elapsedHours / totalHours) * 100
      : 0;

    const dividendsPaid = Number(investment.dividends_paid || 0);
   const lastDividendHour = Number(investment.last_dividend_hour || 0);

const lastDividendUpdate = lastDividendHour > 0
  ? new Date(
      new Date(investment.start_date).getTime() +
      lastDividendHour * 60 * 60 * 1000
    )
  : null;
    const remainingReturns = Math.max(
      0,
      Number(investment.total_returns) - dividendsPaid
    );
        
return (
  <div
    key={investment.id}
    style={{
      background: "#ffffff",
      padding: 20,
      borderRadius: 20,
      border: "1px solid #dbe5f2",
      boxShadow: "0 6px 20px rgba(30, 64, 175, 0.07)",
      marginBottom: 20,
    }}
  >
    {/* Investment heading */}
    <div style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 10,
      marginBottom: 20,
    }}>
      <h4 style={{
        color: "#172554",
        fontSize: 18,
        fontWeight: 800,
        margin: 0,
      }}>
        {investment.package_name}
      </h4>

      <span style={{
        background: "#dcfce7",
        color: "#15803d",
        padding: "6px 12px",
        borderRadius: 20,
        fontSize: 11,
        fontWeight: 800,
      }}>
        ACTIVE
      </span>
    </div>

    {/* Financial information */}
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
      gap: 10,
    }}>
      <div style={{
        background: "#eff6ff",
        padding: 14,
        borderRadius: 13,
      }}>
        <p style={{ color: "#1d4ed8", fontSize: 11, fontWeight: 700, margin: 0 }}>
          AMOUNT INVESTED
        </p>
        <h3 style={{ color: "#1e3a8a", fontSize: 19, margin: "7px 0 0" }}>
          GH₵{principal.toFixed(2)}
        </h3>
      </div>

      <div style={{
        background: "#ecfdf5",
        padding: 14,
        borderRadius: 13,
      }}>
        <p style={{ color: "#15803d", fontSize: 11, fontWeight: 700, margin: 0 }}>
          HOURLY DIVIDEND
        </p>
        <h3 style={{ color: "#166534", fontSize: 19, margin: "7px 0 0" }}>
          GH₵{(principal * dailyRate / 24).toFixed(3)}
        </h3>
      </div>

      <div style={{
        background: "#fff7ed",
        padding: 14,
        borderRadius: 13,
      }}>
        <p style={{ color: "#c2410c", fontSize: 11, fontWeight: 700, margin: 0 }}>
          DAILY RETURN
        </p>
        <h3 style={{ color: "#9a3412", fontSize: 19, margin: "7px 0 0" }}>
          GH₵{(principal * dailyRate).toFixed(2)}
        </h3>
      </div>

      <div style={{
        background: "#f5f3ff",
        padding: 14,
        borderRadius: 13,
      }}>
        <p style={{ color: "#6d28d9", fontSize: 11, fontWeight: 700, margin: 0 }}>
          TOTAL PROJECTED RETURN
        </p>
        <h3 style={{ color: "#5b21b6", fontSize: 19, margin: "7px 0 0" }}>
          GH₵{Number(investment.total_returns).toFixed(2)}
        </h3>
      </div>
    </div>

    {/* Dividend earnings */}
    <div style={{
      marginTop: 16,
      padding: 17,
      background: "linear-gradient(135deg, #ecfdf5, #f0fdf4)",
      border: "1px solid #bbf7d0",
      borderRadius: 15,
    }}>
      <p style={{
        color: "#166534",
        fontSize: 13,
        fontWeight: 800,
        margin: 0,
      }}>
        DIVIDENDS EARNED
      </p>

      <h2 style={{
        color: "#15803d",
        fontSize: 29,
        fontWeight: 800,
        margin: "7px 0",
      }}>
        GH₵{dividendsPaid.toFixed(2)}
      </h2>

      <p style={{
        color: "#475569",
        fontSize: 13,
        margin: "8px 0 0",
      }}>
        Remaining projected dividends:
        <strong> GH₵{remainingReturns.toFixed(2)}</strong>
      </p>

      <div style={{
        borderTop: "1px solid #bbf7d0",
        marginTop: 13,
        paddingTop: 11,
      }}>
        <p style={{
          color: "#64748b",
          fontSize: 12,
          margin: 0,
        }}>
          Last dividend update
        </p>

        <p style={{
          color: "#334155",
          fontSize: 13,
          fontWeight: 600,
          margin: "5px 0 0",
        }}>
          {lastDividendUpdate
            ? lastDividendUpdate.toLocaleString()
            : "Awaiting first completed hour"}
        </p>
      </div>
    </div>

    {/* Investment progress */}
    <div style={{ marginTop: 22 }}>
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 9,
      }}>
        <strong style={{ color: "#334155", fontSize: 14 }}>
          Investment progress
        </strong>

        <strong style={{ color: "#2563eb", fontSize: 14 }}>
          {progress.toFixed(1)}%
        </strong>
      </div>

      <div style={{
        width: "100%",
        height: 11,
        background: "#e2e8f0",
        borderRadius: 20,
        overflow: "hidden",
      }}>
        <div style={{
          width: `${progress}%`,
          height: "100%",
          background: "linear-gradient(90deg, #2563eb, #16a34a)",
          borderRadius: 20,
          transition: "width 0.4s ease",
        }} />
      </div>

      <div style={{
        display: "flex",
        justifyContent: "space-between",
        gap: 10,
        marginTop: 13,
      }}>
        <div>
          <p style={{ color: "#64748b", fontSize: 11, margin: 0 }}>
            HOURS COMPLETED
          </p>
          <strong style={{ color: "#172554", fontSize: 14 }}>
            {elapsedHours} / {totalHours}
          </strong>
        </div>

        <div style={{ textAlign: "right" }}>
          <p style={{ color: "#64748b", fontSize: 11, margin: 0 }}>
            TIME REMAINING
          </p>
          <strong style={{ color: "#172554", fontSize: 14 }}>
            {Math.floor(remainingHours / 24)} days, {remainingHours % 24} hours
          </strong>
        </div>
      </div>
    </div>

    {/* Maturity information */}
    <div style={{
      marginTop: 18,
      padding: 13,
      background: "#f8fafc",
      borderRadius: 12,
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
    }}>
      <span style={{ color: "#64748b", fontSize: 13 }}>
        Maturity date
      </span>

      <strong style={{ color: "#172554", fontSize: 14 }}>
        {new Date(investment.maturity_date).toLocaleDateString()}
      </strong>
     </div>
   </div>
  );
})}
  </div>
)}

   <h3 style={{
  fontSize: 22,
  color: "#172554",
  marginBottom: 20,
}}>
  Completed Investments
</h3>

{investmentsList.filter((investment) => investment.status === "completed").length === 0 ? (
  <p style={{ color: "#64748b", marginBottom: 25 }}>
    No completed investments yet.
  </p>
) : (
  <div style={{
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
    gap: 20,
    marginBottom: 30,
  }}>
    {investmentsList
      .filter((investment) => investment.status === "completed")
      .map((investment) => (
        <div key={investment.id} style={{
          background: "white",
          padding: 20,
          borderRadius: 12,
          border: "1px solid #e2e8f0",
        }}>
          <h4 style={{ color: "#172554", fontSize: 18 }}>
            {investment.package_name}
          </h4>

          <p>Amount invested: GH₵{Number(investment.principal).toFixed(2)}</p>
          <p>Total return paid: GH₵{Number(investment.total_returns).toFixed(2)}</p>
          <p>Completed: {new Date(investment.maturity_date).toLocaleDateString()}</p>

          <p style={{ color: "#16a34a", fontWeight: 700, marginTop: 10 }}>
            COMPLETED
          </p>
        </div>
      ))}
  </div>
)}
    <h3 style={{ fontSize: 22, color: "#172554", marginBottom: 20 }}>
      Available Investment Packages
    </h3>
   {purchaseMessage && (
  <p style={{
    padding: 12,
    marginBottom: 18,
    borderRadius: 8,
    background: "#eff6ff",
    color: "#1e40af",
  }}>
    {purchaseMessage}
  </p>
)}

    {packagesList.length === 0 ? (
      <p style={{ color: "#64748b" }}>
        No investment packages are currently available.
      </p>
    ) : (
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
        gap: 20,
      }}>
        {packagesList.map((pkg) => (
          <div key={pkg.id} style={{
            background: "white",
            borderRadius: 12,
            overflow: "hidden",
            border: "1px solid #e2e8f0",
          }}>
            {pkg.image_url ? (
              <img
                src={pkg.image_url}
                alt={pkg.package_name}
                style={{
                  width: "100%",
                  height: 190,
                  objectFit: "cover",
                }}
              />
            ) : (
              <div style={{
                height: 190,
                background: "#f1f5f9",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#64748b",
              }}>
                No package image
              </div>
            )}

            <div style={{ padding: 20 }}>
              <h4 style={{ fontSize: 19, color: "#172554" }}>
                {pkg.package_name}
              </h4>

              <p style={{ color: "#64748b", marginTop: 10 }}>
                {pkg.description || "Investment package"}
              </p>

              <h3 style={{
                color: "#1d4ed8",
                fontSize: 24,
                marginTop: 15,
              }}>
                GH₵ {Number(pkg.amount).toFixed(2)}
              </h3>

              <p style={{ color: "#64748b", marginTop: 8 }}>
                Duration: {pkg.duration_days} days
              </p>
             <button
  onClick={() => purchasePackage(pkg.id)}
  disabled={purchaseLoading}
  style={{
    width: "100%",
    marginTop: 18,
    padding: "13px",
    background: purchaseLoading ? "#94a3b8" : "#1d4ed8",
    color: "white",
    border: "none",
    borderRadius: 8,
    fontWeight: 700,
    cursor: purchaseLoading ? "not-allowed" : "pointer",
  }}
>
  {purchaseLoading && purchasingPackageId === pkg.id
    ? "Processing..."
    : "Invest Now"}
</button>
            </div>
          </div>
        ))}
      </div>
    )}
  </section>
 ) : activeTab === "Wallet" ? (
  <section style={{
    background: "white",
    padding: 25,
    borderRadius: 12,
    border: "1px solid #e2e8f0",
  }}>
    <h3 style={{ fontSize: 22, color: "#172554", marginBottom: 20 }}>
      My Wallet
    </h3>

    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
      gap: 18,
    }}>
         
<div style={{
  background: "#eff6ff",
   padding: 16,
   borderRadius: 14,
   boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
}}>
  <p style={{ color: "#475569" }}>Purchase Balance</p>

  <h2 style={{ color: "#1d4ed8", fontSize: 28, marginTop: 10 }}>
    GH₵ {purchaseBalance.toFixed(2)}
  </h2>

  <p style={{ color: "#64748b", fontSize: 13, marginTop: 8 }}>
    Used for purchasing investment packages.
  </p>

  <div style={{ marginTop: 20 }}>
    <label style={{
      display: "block",
      color: "#1e3a8a",
      fontWeight: 600,
      marginBottom: 8,
    }}>
      Deposit Amount (GH₵)
    </label>

    <input
      type="number"
      min="1"
      step="0.01"
      value={depositAmount}
      onChange={(e) => setDepositAmount(e.target.value)}
      placeholder="Enter amount"
      style={{
        width: "100%",
        padding: 13,
        border: "1px solid #bfdbfe",
        borderRadius: 8,
        fontSize: 16,
        boxSizing: "border-box",
      }}
    />
  </div>

  <button
    onClick={submitDeposit}
    disabled={depositLoading}
    style={{
      width: "100%",
      marginTop: 15,
      padding: "16px",
      background: "#1d4ed8",
      color: "white",
      border: "none",
      borderRadius: 10,
      fontSize: 17,
      fontWeight: 800,
      cursor: "pointer",
    }}
  >
    {depositLoading ? "PLEASE WAIT..." : "＋ ADD MONEY"}
  </button>

  {depositMessage && (
    <p style={{
      marginTop: 12,
      color: "#1e40af",
      fontSize: 13,
    }}>
      {depositMessage}
    </p>
  )}
</div>
       
            <div style={{
        background: "#f0fdf4",
        padding: 16,
        borderRadius: 14,
        boxShadow: "0 2px 8px rgba(0,0,0,0.05)", 
      }}>
        <p style={{ color: "#475569" }}>Withdrawable Balance</p>
        <h2 style={{ color: "#15803d", fontSize: 26, marginTop: 10 }}>
          GH₵ {withdrawableBalance.toFixed(2)}
        </h2>
        <p style={{ color: "#64748b", fontSize: 13, marginTop: 8 }}>
          Available for withdrawals and purchases.
        </p>
      </div>
    </div>

    <div style={{
      marginTop: 30,
      padding: 16,
      border: "1px solid #e2e8f0",
      borderRadius: 14,
    }}>
      <h3 style={{ fontSize: 20, color: "#172554" }}>
        Request a Withdrawal
      </h3>

      <p style={{ color: "#64748b", marginTop: 8 }}>
        Minimum withdrawal: GH₵50. A 10% withdrawal fee applies.
      </p>

      <div style={{ marginTop: 20 }}>
        <label>Withdrawal Amount (GH₵)</label>
        <input
          type="number"
          min="50"
          step="0.01"
          value={withdrawalAmount}
          onChange={(e) => setWithdrawalAmount(e.target.value)}
          placeholder="Enter amount"
          style={{
            display: "block",
            width: "100%",
            padding: 13,
            marginTop: 8,
            border: "1px solid #cbd5e1",
            borderRadius: 8,
          }}
        />
      </div>

      <div style={{ marginTop: 18 }}>
        <label>Payment Method</label>
        <select
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value)}
          style={{
            display: "block",
            width: "100%",
            padding: 13,
            marginTop: 8,
            border: "1px solid #cbd5e1",
            borderRadius: 8,
            background: "white",
          }}
        >
          <option value="Mobile Money">Mobile Money</option>
        </select>
      </div>

      <div style={{ marginTop: 18 }}>
        <label>Mobile Money Number and Account Name</label>
        <input
          type="text"
          value={paymentDetails}
          onChange={(e) => setPaymentDetails(e.target.value)}
          placeholder="e.g. 024XXXXXXX - Account Name"
          style={{
            display: "block",
            width: "100%",
            padding: 13,
            marginTop: 8,
            border: "1px solid #cbd5e1",
            borderRadius: 8,
          }}
        />
      </div>

      {Number(withdrawalAmount) >= 50 && (
        <div style={{
          background: "#f8fafc",
          padding: 15,
          borderRadius: 8,
          marginTop: 18,
        }}>
          <p>Withdrawal amount: GH₵{Number(withdrawalAmount).toFixed(2)}</p>
          <p>10% fee: GH₵{(Number(withdrawalAmount) * 0.1).toFixed(2)}</p>
          <p style={{ fontWeight: 700, marginTop: 8 }}>
            You will receive: GH₵{(Number(withdrawalAmount) * 0.9).toFixed(2)}
          </p>
        </div>
      )}

      <button
        onClick={submitWithdrawal}
        disabled={withdrawalLoading}
        style={{
          width: "100%",
          padding: 14,
          marginTop: 20,
          background: "#1d4ed8",
          color: "white",
          border: "none",
          borderRadius: 8,
          fontWeight: 700,
          cursor: withdrawalLoading ? "not-allowed" : "pointer",
        }}
      >
        {withdrawalLoading ? "Submitting..." : "Submit Withdrawal Request"}
      </button>

      {withdrawalMessage && (
        <p style={{
          marginTop: 15,
          color: "#334155",
          fontWeight: 600,
        }}>
          {withdrawalMessage}
        </p>
      )}
    </div>
   <div style={{
  marginTop: 22,
  padding: 14,
  border: "1px solid #e2e8f0",
  borderRadius: 14,
  background: "white",
}}>
  <h3 style={{
    fontSize: 17,
    color: "#172554",
    marginBottom: 12,
  }}>
    Withdrawal History
  </h3>

  {withdrawalHistory.length === 0 ? (
    <p style={{ color: "#64748b", fontSize: 13 }}>
      You have not made any withdrawal requests yet.
    </p>
  ) : (
    <div style={{ overflowX: "auto" }}>
      <table style={{
        width: "100%",
        borderCollapse: "collapse",
        minWidth: 600,
      }}>
        <thead>
          <tr style={{ textAlign: "left", color: "#64748b" }}>
            <th style={{ padding: 12 }}>Date</th>
            <th style={{ padding: 12 }}>Amount</th>
            <th style={{ padding: 12 }}>Fee</th>
            <th style={{ padding: 12 }}>You Receive</th>
            <th style={{ padding: 12 }}>Method</th>
            <th style={{ padding: 12 }}>Status</th>
          </tr>
        </thead>

        <tbody>
          {withdrawalHistory.map((item) => (
            <tr key={item.id}>
              <td style={{ padding: 12, borderTop: "1px solid #e2e8f0" }}>
                {new Date(item.created_at).toLocaleDateString()}
              </td>
              <td style={{ padding: 12, borderTop: "1px solid #e2e8f0" }}>
                GH₵{Number(item.requested_amount).toFixed(2)}
              </td>
              <td style={{ padding: 12, borderTop: "1px solid #e2e8f0" }}>
                GH₵{Number(item.fee_amount).toFixed(2)}
              </td>
              <td style={{ padding: 12, borderTop: "1px solid #e2e8f0" }}>
                GH₵{Number(item.net_amount).toFixed(2)}
              </td>
              <td style={{ padding: 12, borderTop: "1px solid #e2e8f0" }}>
                {item.payment_method}
              </td>
              <td style={{ padding: 12, borderTop: "1px solid #e2e8f0" }}>
                {item.status.toUpperCase()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}
</div>
  </section>
 ) : activeTab === "Referrals" ? (
  <section style={{ display: "grid", gap: 18 }}>

    {/* Referral link card */}
    <div style={{
      background: "linear-gradient(135deg, #1769e0, #123b91)",
      padding: 24,
      borderRadius: 16,
      color: "white",
    }}>
      <h3 style={{ fontSize: 21, marginBottom: 8 }}>
        Invite & Earn
      </h3>

      <p style={{ fontSize: 13, opacity: 0.9 }}>
        Earn 25% of the first successful investment made by each person you refer.
      </p>

      <p style={{ marginTop: 22, fontSize: 12, opacity: 0.8 }}>
        YOUR REFERRAL CODE
      </p>

      <h2 style={{
        fontSize: 25,
        letterSpacing: 2,
        marginTop: 5,
      }}>
        {referralCode || "Loading..."}
      </h2>

      <button
        onClick={() => {
          const link =
            `${window.location.origin}/register?ref=${encodeURIComponent(referralCode)}`;

          navigator.clipboard.writeText(link);
          alert("Referral link copied!");
        }}
        disabled={!referralCode}
        style={{
          marginTop: 18,
          padding: "12px 20px",
          background: "#facc15",
          color: "#172554",
          border: "none",
          borderRadius: 9,
          fontWeight: 800,
          cursor: "pointer",
        }}
      >
        COPY REFERRAL LINK
      </button>
    </div>

    {/* Referral statistics */}
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
      gap: 14,
    }}>
      <div style={{
        background: "white",
        padding: 18,
        borderRadius: 14,
      }}>
        <p style={{ color: "#64748b", fontSize: 12 }}>
          Total Referrals
        </p>
        <h2 style={{ color: "#1769e0", marginTop: 8 }}>
          {referralsList.length}
        </h2>
      </div>

      <div style={{
        background: "white",
        padding: 18,
        borderRadius: 14,
      }}>
        <p style={{ color: "#64748b", fontSize: 12 }}>
          Pending
        </p>
        <h2 style={{ color: "#d97706", marginTop: 8 }}>
          {referralsList.filter(r => r.status === "pending").length}
        </h2>
      </div>

      <div style={{
        background: "white",
        padding: 18,
        borderRadius: 14,
      }}>
        <p style={{ color: "#64748b", fontSize: 12 }}>
          Total Earned
        </p>
        <h2 style={{ color: "#16a34a", marginTop: 8 }}>
          GH₵ {referralsList
            .filter(r => r.status === "approved")
            .reduce((sum, r) => sum + Number(r.commission_amount || 0), 0)
            .toFixed(2)}
        </h2>
      </div>
    </div>

    {/* Referral history */}
    <div style={{
      background: "white",
      padding: 20,
      borderRadius: 14,
    }}>
      <h3 style={{
        color: "#172554",
        fontSize: 18,
        marginBottom: 16,
      }}>
        My Referrals
      </h3>

      {referralsList.length === 0 ? (
        <p style={{ color: "#64748b", fontSize: 13 }}>
          You haven't referred anyone yet. Share your referral link to get started!
        </p>
      ) : (
        <div style={{
          display: "grid",
          gap: 12,
        }}>
          {referralsList.map((referral) => (
            <div key={referral.id} style={{
              padding: 14,
              border: "1px solid #e2e8f0",
              borderRadius: 10,
            }}>
              <div style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 10,
                flexWrap: "wrap",
              }}>
                <strong style={{ color: "#172554", fontSize: 13 }}>
                  Referred Investor
                </strong>

                <span style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: referral.status === "approved"
                    ? "#16a34a"
                    : referral.status === "pending"
                    ? "#d97706"
                    : "#dc2626",
                }}>
                  {referral.status.toUpperCase()}
                </span>
              </div>

              <p style={{
                color: "#64748b",
                fontSize: 12,
                marginTop: 8,
              }}>
                Joined: {new Date(referral.created_at).toLocaleDateString()}
              </p>

              <p style={{
                color: "#475569",
                fontSize: 13,
                marginTop: 8,
              }}>
                First investment: GH₵ {Number(referral.first_purchase_amount || 0).toFixed(2)}
              </p>

              <p style={{
                color: "#16a34a",
                fontSize: 13,
                fontWeight: 700,
                marginTop: 5,
              }}>
                Reward earned: GH₵ {Number(referral.commission_amount || 0).toFixed(2)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>

  </section>
) : (
  <section style={{
    background: "white",
    padding: 18,
    borderRadius: 14,
    border: "1px solid #e2e8f0",
    boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
  }}>
    <h3 style={{
      fontSize: 18,
      color: "#172554",
    }}>
      {activeTab}
    </h3>

    <p style={{
      color: "#64748b",
      marginTop: 7,
      fontSize: 13,
    }}>
      Your {activeTab.toLowerCase()} information will appear here.
    </p>
  </section>
)}
       </div>
      {/* SPACE FOR FLOATING BOTTOM NAVIGATION */}
<div style={{ height: 150, width: "100%" }} />
     {/* SHOPPA FLOATING BOTTOM NAVIGATION */}
<nav style={{
  position: "fixed",
  bottom: 12,
  left: "50%",
  transform: "translateX(-50%)",
  width: "calc(100% - 24px)",
  maxWidth: 520,
  padding: 10,
  borderRadius: 24,
  background: "linear-gradient(145deg, #ffffff, #e8eef9)",
  boxShadow: "0 8px 25px rgba(15, 23, 42, 0.22), inset 0 2px 4px white",
  border: "1px solid #dbe5f5",
  display: "grid",
  gridTemplateColumns: "repeat(4, 1fr)",
  gap: 8,
  zIndex: 1000,
}}>
  {[
    { label: "HOME", tab: "Overview", icon: "🏠", color: "#2563eb" },
    { label: "PACKAGES", tab: "My Investments", icon: "🛍️", color: "#7c3aed" },
    { label: "REFERRAL", tab: "Referrals", icon: "👥", color: "#0d9488" },
    { label: "WALLET", tab: "Wallet", icon: "💰", color: "#d97706" },
  ].map((item) => {
    const active = activeTab === item.tab;

    return (
      <button
        key={item.tab}
        onClick={() => setActiveTab(item.tab)}
        style={{
          border: "none",
          borderRadius: 17,
          padding: "10px 2px",
          background: active
            ? `linear-gradient(145deg, ${item.color}, #123b91)`
            : "linear-gradient(145deg, #ffffff, #e9eef7)",
          color: active ? "white" : "#475569",
          boxShadow: active
            ? `0 5px 12px ${item.color}66, inset 0 2px 3px rgba(255,255,255,0.35)`
            : "0 3px 6px rgba(15,23,42,0.10), inset 0 2px 3px white",
          cursor: "pointer",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 5,
          transform: active ? "translateY(-4px)" : "translateY(0)",
          transition: "all 0.2s ease",
        }}
      >
        <span style={{ fontSize: 22 }}>
          {item.icon}
        </span>

        <span style={{
          fontSize: 9,
          fontWeight: 900,
          letterSpacing: 0.3,
        }}>
          {item.label}
        </span>

        {active && (
          <span style={{
            width: 17,
            height: 3,
            borderRadius: 5,
            background: "#facc15",
          }} />
        )}
      </button>
    );
  })}
</nav>
    </main>
  );
}

import { useEffect, useState } from "react";
import "./App.css";
import { api, setToken, type AuthResponse, type BookingDto, type ServiceCategoryDto, type ServiceDto } from "./lib/api";
import { connectBookingHub, disconnectBookingHub } from "./lib/signalr";
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import ApplyCoupon from "./ApplyCoupon";
import ReferAFriend from "./ReferAFriend";
import SocialLinks from "./SocialLinks";
import ForgotPassword from "./ForgotPassword";
import FooterMarquee from "./FooterMarquee";
import { generateInvoice } from "./lib/invoice";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const SERVICE_IMAGES: Record<string, string> = {
  "Standard Home Cleaning": "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&q=80&w=600",
  "Deep Home Cleaning": "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?auto=format&fit=crop&q=80&w=600",
  "Kitchen Cleaning": "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&q=80&w=600",
  "Utensil Washing": "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&q=80&w=600",
  "Laundry & Folding": "https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?auto=format&fit=crop&q=80&w=600",
  "Home Cook (2 Hours)": "https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&q=80&w=600",
};
const DEFAULT_IMAGE = "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&q=80&w=600";

export default function App() {
  const [session, setSession] = useState<AuthResponse | null>(null);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("Test User");
  const [phoneNumber, setPhoneNumber] = useState("+919876543210");
  const [city, setCity] = useState("Pune");
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  const [initialPromoCode] = useState<string>(() => {
    if (typeof window === "undefined") return "";
    const params = new URLSearchParams(window.location.search);
    return (params.get("code") ?? "").trim().toUpperCase();
  });

  const [rescheduleTarget, setRescheduleTarget] = useState<BookingDto | null>(null);
  const [newDateTime, setNewDateTime] = useState<string>("");
  const [reviewBookingId, setReviewBookingId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingDto | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");

  const [sosTarget, setSosTarget] = useState<BookingDto | null>(null);
  const [sosReason, setSosReason] = useState("");
  const [sosBusy, setSosBusy] = useState(false);

  const [catalog, setCatalog] = useState<ServiceCategoryDto[]>([]);
  const [bookings, setBookings] = useState<BookingDto[]>([]);
  const [selectedService, setSelectedService] = useState<ServiceDto | null>(null);
  const [address, setAddress] = useState("Flat 101, Baner");
  const [scheduledAt, setScheduledAt] = useState(() => {
    const future = new Date(Date.now() + 2 * 3600_000);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${future.getFullYear()}-${pad(future.getMonth() + 1)}-${pad(future.getDate())}T${pad(future.getHours())}:${pad(future.getMinutes())}`;
  });
  const [recurrenceRule, setRecurrenceRule] = useState<"" | "Weekly" | "BiWeekly" | "Monthly">("");
  const [recurrenceCount, setRecurrenceCount] = useState(4);

  useEffect(() => {
    let retries = 0;
    const load = () => {
      api.services().then(setCatalog).catch(e => {
        if (retries < 3) { retries++; setTimeout(load, 2000); } else { setError(`Failed to load services: ${e.message}`); }
      });
    };
    load();
  }, []);

  useEffect(() => {
    if (!session) return;
    connectBookingHub((method: string) => {
      setLive(`${method.replace('Booking', '')} update received`);
      api.myBookings().then(setBookings).catch(e => console.error("Bookings load failed:", e.message));
    });
    return () => disconnectBookingHub();
  }, [session]);

  async function submitAuth(e: React.FormEvent) {
    e.preventDefault(); setError(null);
    try {
      if (mode === "login") {
        const res = await api.login({ email, password });
        setToken(res.token); setSession(res); setBookings(await api.myBookings());
      } else {
        const res = await api.register({ fullName, email, phoneNumber, password, role: 1, city });
        setToken(res.token); setSession(res); setBookings(await api.myBookings());
        const refCode = new URLSearchParams(window.location.search).get("ref");
        if (refCode) {
          try { await api.acceptReferral({ referralCode: refCode, refereeEmail: email }); } catch { }
        }
      }
    } catch (err) { setError((err as Error).message); }
  }

  async function submitBooking(e: React.FormEvent) {
    e.preventDefault(); if (!selectedService) return setError("Select a service.");
    setError(null);
    try {
      const payload: {
        serviceId: string;
        scheduledStartUtc: string;
        durationMinutes: number;
        addressLine: string;
        city: string;
        pincode?: string;
        notes?: string;
        recurrenceRule?: "Weekly" | "BiWeekly" | "Monthly";
        recurrenceCount?: number;
      } = {
        serviceId: selectedService.id,
        scheduledStartUtc: new Date(scheduledAt).toISOString(),
        durationMinutes: selectedService.durationMinutes,
        addressLine: address,
        city,
        pincode: "411045",
        notes: "Please ring the bell.",
      };
      if (recurrenceRule) {
        payload.recurrenceRule = recurrenceRule;
        payload.recurrenceCount = recurrenceCount;
      }
      await api.createBooking(payload);
      setBookings(await api.myBookings());
      setSelectedService(null);
      setRecurrenceRule("");
      setRecurrenceCount(4);
    } catch (err) { setError((err as Error).message); }
  }

  async function handlePay(b: BookingDto) {
    setError(null);
    try {
      const order = await api.payBooking(b.id);
      if (order.isMock) {
        if (!confirm(`[MOCK MODE] Simulate successful payment of ₹${order.amount}?`)) return;
        await api.verifyPayment(b.id, { razorpayOrderId: order.orderId, razorpayPaymentId: `pay_mock_${Date.now()}`, razorpaySignature: "mock_signature" });
        setBookings(await api.myBookings());
        return;
      }
      const rzp = new (window as any).Razorpay({
        key: order.keyId, amount: Math.round(order.amount * 100), currency: order.currency || "INR", name: "GharMitra", description: `Booking ${order.bookingNumber}`,
        order_id: order.orderId, prefill: { name: order.customerName, email: order.customerEmail, contact: order.customerPhone },
        theme: { color: "#DC2626" },
        handler: async function (response: any) {
          try {
            await api.verifyPayment(b.id, { razorpayOrderId: response.razorpay_order_id, razorpayPaymentId: response.razorpay_payment_id, razorpaySignature: response.razorpay_signature });
            setBookings(await api.myBookings()); alert("Payment successful! Your booking is confirmed.");
          } catch (err) { setError(`Payment verification failed: ${(err as Error).message}`); }
        },
        modal: { ondismiss: function () { setError("Payment cancelled. Your booking is still unpaid."); } }
      });
      rzp.open();
    } catch (err) { setError((err as Error).message); }
  }

  function cancel(b: BookingDto) { setCancelTarget(b); }
  async function confirmCancel(reason: string) {
    if (!cancelTarget) return;
    try { await api.cancelBooking(cancelTarget.id, reason); setBookings(await api.myBookings()); setCancelTarget(null); }
    catch (err) { setError((err as Error).message); }
  }

  async function confirmSos() {
    if (!sosTarget) return;
    setSosBusy(true);
    try {
      await api.triggerSos(sosTarget.id, sosReason || undefined);
      setBookings(await api.myBookings());
      setSosTarget(null);
      setSosReason("");
      alert("🆘 SOS alert sent. Admin has been notified.");
    } catch (err) {
      alert("SOS failed: " + (err as Error).message);
    } finally {
      setSosBusy(false);
    }
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault(); if (!reviewBookingId) return;
    setError(null);
    try {
      await api.submitReview(reviewBookingId, { rating: reviewRating, comment: reviewComment || undefined });
      setReviewBookingId(null); setReviewComment(""); setReviewRating(5); alert("Thank you! Your review has been submitted.");
    } catch (err) { setError((err as Error).message); }
  }

  function openReschedule(b: BookingDto) {
    setRescheduleTarget(b);
    const dt = new Date(b.scheduledStartUtc);
    dt.setMinutes(dt.getMinutes() - dt.getTimezoneOffset());
    setNewDateTime(dt.toISOString().slice(0, 16));
  }

  async function confirmReschedule() {
    if (!rescheduleTarget || !newDateTime) return;
    setError(null);
    try {
      await api.rescheduleBooking(rescheduleTarget.id, new Date(newDateTime).toISOString());
      setRescheduleTarget(null); setNewDateTime(""); setBookings(await api.myBookings()); alert("Booking rescheduled successfully.");
    } catch (err) { setError((err as Error).message); }
  }

  function logout() { disconnectBookingHub(); setToken(null); setSession(null); setBookings([]); setLive(null); }

  // ─── UNAUTHENTICATED VIEW (hero + login, two-column on desktop) ───
  if (!session) {
    const hasToken = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("token");
    return (
      <div className="app-container">
        <header className="app-header"><div className="header-inner"><a href="#" className="logo">🏠 GharMitra</a><div className="header-nav"><button className="btn-outline" onClick={() => setMode("login")}>Sign In</button></div></div></header>
        <main>
          <div className="auth-hero-wrap" style={{
            background: "linear-gradient(135deg, #FEF2F2 0%, #FFFFFF 40%, #FFF7ED 100%)",
            minHeight: "calc(100vh - 80px)",
            display: "flex",
            alignItems: "center",
            padding: "2rem 1.5rem"
          }}>
            <div className="auth-hero-grid">
              <div className="auth-hero-left">
                <div style={{
                  display: "inline-block",
                  padding: "0.4rem 1rem",
                  background: "#FFEDD5",
                  color: "#EA580C",
                  borderRadius: "999px",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  marginBottom: "1.5rem",
                  border: "1px solid #FED7AA"
                }}>
                  ✨ Trusted home services in Pune
                </div>
                <h1 className="auth-hero-title">
                  Get House Help in{" "}
                  <span style={{
                    background: "linear-gradient(135deg, #DC2626 0%, #EA580C 100%)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text"
                  }}>
                    10 min
                  </span>
                </h1>
                <p className="auth-hero-subtitle">
                  Trained, verified experts for home cleaning, dishwashing, laundry, and more — at your door in about 10 minutes.
                </p>
                <div className="auth-hero-trust">
                  <div>✅ Aadhaar-verified pros</div>
                  <div>💰 Fixed pricing</div>
                  <div>↩️ 24h refund policy</div>
                </div>
              </div>

              <div className="auth-login-wrap">
                {showForgot || hasToken ? (
                  <ForgotPassword onBack={() => { setShowForgot(false); window.history.replaceState({}, document.title, window.location.pathname); }} />
                ) : (
                  <div className="card" style={{
                    maxWidth: 420,
                    margin: "0 auto",
                    boxShadow: "0 10px 40px rgba(0,0,0,0.08)"
                  }}>
                    <h2 style={{ textAlign: "center", marginBottom: "1.5rem" }}>{mode === "login" ? "Welcome Back" : "Create an Account"}</h2>
                    <form onSubmit={submitAuth} style={{ display: "grid", gap: "1rem" }}>
                      {mode === "register" && (
                        <>
                          <input value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Full name" required />
                          <input value={phoneNumber} onChange={e => setPhoneNumber(e.target.value)} placeholder="Phone (+919876543210)" required />
                          <input value={city} onChange={e => setCity(e.target.value)} placeholder="City" required />
                        </>
                      )}
                      <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" required />
                      <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" required />
                      {mode === "login" && (
                        <p style={{ textAlign: "right", margin: 0, fontSize: "0.85rem" }}>
                          <span style={{ color: "var(--primary)", cursor: "pointer", fontWeight: 600 }} onClick={() => setShowForgot(true)}>Forgot Password?</span>
                        </p>
                      )}
                      <button type="submit" className="btn-primary" style={{ padding: "0.8rem" }}>{mode === "login" ? "Sign In" : "Create Account"}</button>
                    </form>
                    <p style={{ textAlign: "center", marginTop: "1rem", fontSize: "0.9rem" }}>
                      {mode === "login" ? "New here? " : "Already have an account? "}
                      <span style={{ color: "var(--primary)", cursor: "pointer", fontWeight: 600 }} onClick={() => setMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "Create an account" : "Sign In"}</span>
                    </p>
                    {error && <p style={{ color: "var(--danger)", marginTop: "1rem", textAlign: "center" }}>{error}</p>}
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
        <footer className="app-footer">
          <FooterMarquee />
          <div className="footer-inner footer-inner-row">
            <div className="footer-brand-col">
              <span className="footer-logo">🏠 GharMitra</span>
            </div>
            <div className="footer-links-col">
              <a href="/privacy" className="footer-link">Privacy</a>
              <span className="footer-sep">·</span>
              <a href="/terms" className="footer-link">Terms</a>
              <span className="footer-sep">·</span>
              <a href="/contact" className="footer-link">Contact</a>
            </div>
            <div className="footer-social-col">
              <SocialLinks />
            </div>
            <div className="footer-copy-col">
              © 2026 GharMitra
            </div>
          </div>
        </footer>
      </div>
    );
  }

  // ─── AUTHENTICATED VIEW (dashboard) ───
  return (
    <div className="app-container">
      <header className="app-header">
        <div className="header-inner"><a href="#" className="logo">🏠 GharMitra</a><button className="mobile-menu-toggle" onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? "✕" : "☰"}</button><div className="header-nav" style={{ display: mobileOpen ? "flex" : "none", alignItems: "center", gap: "12px" }}>
            <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "var(--primary)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: "1.1rem" }}>{session.fullName.charAt(0).toUpperCase()}</div>
            <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.2 }}>
              <span style={{ fontWeight: 600, fontSize: "0.95rem" }}>{session.fullName}</span>
              <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{session.email} <span style={{ fontWeight: 600, color: "var(--primary)" }}>{session.role}</span></span>
            </div>
            <button className="btn-outline" onClick={logout}>Sign out</button>
          </div></div>
      </header>
      <main>
        {live && <div className="live-bar">📡 Live: {live}</div>}
        <h2 style={{ marginBottom: "1.5rem" }}>Our Services</h2>
        <div className="service-grid-full">
          {catalog.flatMap(c => c.services).map(s => (
            <div key={s.id} className="service-card-large">
              <img src={SERVICE_IMAGES[s.name] || DEFAULT_IMAGE} alt={s.name} />
              <div className="service-card-overlay">
                <h3>{s.name}</h3>
                <p>From ₹{s.basePrice} • {s.durationMinutes} min</p>
                <button className="btn-primary" style={{ marginTop: "10px", width: "100%", padding: "0.6rem" }} onClick={() => {
                  setSelectedService(s);
                  const future = new Date(Date.now() + 2 * 3600_000);
                  const pad = (n: number) => String(n).padStart(2, "0");
                  const local = `${future.getFullYear()}-${pad(future.getMonth() + 1)}-${pad(future.getDate())}T${pad(future.getHours())}:${pad(future.getMinutes())}`;
                  setScheduledAt(local);
                }}>Book Now</button>
              </div>
            </div>
          ))}
        </div>
        <ReferAFriend />
        <h2 style={{ marginBottom: "1.5rem", marginTop: "3rem" }}>My Bookings</h2>
        <div className="card" style={{ padding: 0 }}>
          {bookings.length === 0 && <p style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)" }}>No bookings yet.</p>}
          {bookings.map(b => (
            <div key={b.id} className="booking-item">
              <div className="booking-info">
                <h4>{b.serviceName}</h4>
                <div className="booking-meta">₹{b.totalAmount} • {new Date(b.scheduledStartUtc).toLocaleString()}</div>
                {b.isRecurring && b.recurrenceRule && (
                  <div style={{ fontSize: "0.8rem", color: "var(--primary)", fontWeight: 600, marginTop: "4px" }}>
                    🔁 {b.recurrenceRule} · Visit {b.recurrenceIndex} of {b.recurrenceCount}
                  </div>
                )}
                {b.refundedAtUtc && (<div style={{ fontSize: "0.8rem", color: "#059669", fontWeight: 600, marginTop: "4px" }}>↩ Refunded ₹{b.refundAmount?.toFixed(2)} • {new Date(b.refundedAtUtc).toLocaleDateString()}</div>)}
                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", marginTop: "0.5rem" }}>
                  <span className={`badge badge-${b.status.toLowerCase()}`}>{b.status}</span>
                  <span className={`badge ${b.paymentStatus === 'Paid' ? 'badge-accepted' : 'badge-pending'}`}>{b.paymentStatus}</span>
                  {b.professionalName && <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Pro: {b.professionalName}</span>}
                </div>
                {b.professionalLatitude && b.professionalLongitude && (
                  <div style={{ height: '200px', width: '100%', marginTop: '15px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border)' }}>
                    <MapContainer center={[b.professionalLatitude, b.professionalLongitude]} zoom={14} style={{ height: '100%', width: '100%' }}>
                      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                      <Marker position={[b.professionalLatitude, b.professionalLongitude]}><Popup>{b.professionalName} is on the way!</Popup></Marker>
                    </MapContainer>
                  </div>
                )}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", minWidth: "140px" }}>
                {b.paymentStatus === "Unpaid" && b.status !== "Cancelled" && (<ApplyCoupon bookingId={b.id} originalAmount={b.totalAmount} paid={false} initialCode={initialPromoCode} onChange={({ newAmount }) => { setBookings(prev => prev.map(x => x.id === b.id ? { ...x, totalAmount: newAmount } : x)); }} />)}
                {b.paymentStatus === "Unpaid" && b.status !== "Cancelled" && (<button onClick={() => handlePay(b)} className="btn-primary btn-sm">Pay Now</button>)}
                {b.paymentStatus === "Paid" && (
                  <button onClick={() => generateInvoice(b, session)} className="btn-outline btn-sm" style={{ fontWeight: 600 }}>
                    📄 Download Invoice
                  </button>
                )}
                {b.status === "Completed" && (<button onClick={() => setReviewBookingId(b.id)} className="btn-primary btn-sm">⭐ Rate Job</button>)}
                {!["Completed", "Cancelled"].includes(b.status) && b.paymentStatus !== "Refunded" && (<button onClick={() => cancel(b)} className="btn-danger btn-sm">Cancel</button>)}
                {!["Completed", "Cancelled"].includes(b.status) && b.paymentStatus === "Paid" && (<button onClick={() => openReschedule(b)} className="btn-outline btn-sm" style={{ marginRight: "0.35rem" }}>Reschedule</button>)}
                {["Assigned", "Accepted", "InProgress"].includes(b.status) && !b.sosTriggeredAtUtc && (
                  <button onClick={() => { setSosTarget(b); setSosReason(""); }} className="btn-danger btn-sm" style={{ background: "#DC2626", fontWeight: 700 }}>🆘 SOS</button>
                )}
                {b.sosTriggeredAtUtc && !b.sosAcknowledgedAtUtc && (
                  <div style={{ fontSize: "0.75rem", color: "#DC2626", fontWeight: 600, marginTop: "4px" }}>🆘 SOS sent · Waiting for admin</div>
                )}
                {b.sosAcknowledgedAtUtc && (
                  <div style={{ fontSize: "0.75rem", color: "#059669", fontWeight: 600, marginTop: "4px" }}>✅ Admin acknowledged SOS</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </main>
      {reviewBookingId && (
        <div className="modal-backdrop" onClick={() => setReviewBookingId(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h2 style={{ marginBottom: "0.5rem" }}>Rate Your Experience</h2>
            <p style={{ color: "var(--text-muted)", marginBottom: "1.5rem", fontSize: "0.9rem" }}>How did we do? Your feedback helps other customers.</p>
            <form onSubmit={submitReview} style={{ display: "grid", gap: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "center", gap: "0.5rem", fontSize: "2.5rem" }}>
                {[1, 2, 3, 4, 5].map(star => (<button key={star} type="button" onClick={() => setReviewRating(star)} style={{ background: "transparent", fontSize: "2.5rem", padding: "0.25rem", cursor: "pointer", color: star <= reviewRating ? "#F59E0B" : "#D1D5DB" }}>★</button>))}
              </div>
              <textarea value={reviewComment} onChange={e => setReviewComment(e.target.value)} placeholder="Optional: share what went well..." rows={4} style={{ padding: "0.75rem", borderRadius: "8px", border: "1px solid var(--border)" }} />
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button type="button" onClick={() => setReviewBookingId(null)} className="btn-outline" style={{ flex: 1, padding: "0.75rem" }}>Cancel</button>
                <button type="submit" className="btn-primary" style={{ flex: 2, padding: "0.75rem" }}>Submit Review</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {selectedService && (
        <div className="modal-backdrop" onClick={() => setSelectedService(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <h2 style={{ margin: 0 }}>Book Service</h2>
              <button style={{ background: "transparent", fontSize: "1.5rem", color: "var(--text-muted)", padding: 0 }} onClick={() => setSelectedService(null)}>×</button>
            </div>
            <form onSubmit={submitBooking} style={{ display: "grid", gap: "1rem" }}>
              <div style={{ background: "#F9FAFB", padding: "1rem", borderRadius: "8px", border: "1px solid var(--border)" }}>
                <strong>{selectedService.name}</strong><br/>
                <span style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>₹{selectedService.basePrice} • {selectedService.durationMinutes} mins</span>
              </div>
              <div><label style={{ fontSize: "0.9rem", fontWeight: 500, display: "block", marginBottom: "0.5rem" }}>Address</label><input value={address} onChange={e => setAddress(e.target.value)} required /></div>
              <div><label style={{ fontSize: "0.9rem", fontWeight: 500, display: "block", marginBottom: "0.5rem" }}>When?</label><input type="datetime-local" value={scheduledAt} onChange={e => setScheduledAt(e.target.value)} required /></div>
              <div>
                <label style={{ fontSize: "0.9rem", fontWeight: 500, display: "block", marginBottom: "0.5rem" }}>Repeat</label>
                <select
                  value={recurrenceRule}
                  onChange={e => {
                    const v = e.target.value as "" | "Weekly" | "BiWeekly" | "Monthly";
                    setRecurrenceRule(v);
                    setRecurrenceCount(v === "Monthly" ? 3 : 4);
                  }}
                  style={{ width: "100%", padding: "0.6rem", border: "1px solid var(--border)", borderRadius: "6px", fontSize: "0.95rem" }}
                >
                  <option value="">One-time booking</option>
                  <option value="Weekly">Weekly × 4 sessions</option>
                  <option value="BiWeekly">Bi-weekly × 4 sessions</option>
                  <option value="Monthly">Monthly × 3 sessions</option>
                </select>
                {recurrenceRule && (
                  <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.4rem" }}>
                    Creates {recurrenceCount} bookings — same service & address,{" "}
                    {recurrenceRule === "Weekly" ? "every 7 days" : recurrenceRule === "BiWeekly" ? "every 14 days" : "every 30 days"}.
                    You can cancel individual future bookings.
                  </p>
                )}
              </div>
              <button type="submit" className="btn-primary" style={{ padding: "1rem", marginTop: "0.5rem" }}>Confirm Booking</button>
            </form>
          </div>
        </div>
      )}
      {rescheduleTarget && (
        <div className="modal-backdrop" onClick={() => setRescheduleTarget(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: "480px" }}>
            <h2 style={{ marginBottom: "0.5rem" }}>Reschedule Booking?</h2>
            <p style={{ color: "var(--text-muted)", marginBottom: "1rem", fontSize: "0.9rem" }}>{rescheduleTarget.bookingNumber} · {rescheduleTarget.serviceName}</p>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem" }}>Current: {new Date(rescheduleTarget.scheduledStartUtc).toLocaleString()}</p>
            <label style={{ fontSize: "0.85rem", fontWeight: 500, display: "block", marginBottom: "0.35rem" }}>New date & time</label>
            <input type="datetime-local" value={newDateTime} onChange={e => setNewDateTime(e.target.value)} style={{ width: "100%", padding: "0.6rem", border: "1px solid var(--border)", borderRadius: "6px", marginBottom: "1rem" }} />
            <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "1rem" }}>Reschedule is free if more than 24 hours before service.</p>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button onClick={() => setRescheduleTarget(null)} className="btn-outline" style={{ flex: 1, padding: "0.75rem" }}>Cancel</button>
              <button onClick={confirmReschedule} disabled={!newDateTime} className="btn-primary" style={{ flex: 1, padding: "0.75rem" }}>Confirm Reschedule</button>
            </div>
          </div>
        </div>
      )}
      {cancelTarget && (<CancelBookingModal booking={cancelTarget} onConfirm={confirmCancel} onClose={() => setCancelTarget(null)} />)}
      {sosTarget && (
        <div className="modal-backdrop" onClick={() => setSosTarget(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: "480px" }}>
            <h2 style={{ marginBottom: "0.5rem", color: "#DC2626" }}>🆘 Send SOS Alert?</h2>
            <p style={{ color: "var(--text-muted)", marginBottom: "1rem", fontSize: "0.9rem" }}>
              This will notify GharMitra admin immediately with the booking details. Use only in an emergency.
            </p>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              Booking: {sosTarget.bookingNumber} · {sosTarget.serviceName}
            </p>
            <div style={{ marginBottom: "1rem" }}>
              <label style={{ fontSize: "0.85rem", fontWeight: 500, display: "block", marginBottom: "0.35rem" }}>Reason (optional)</label>
              <textarea value={sosReason} onChange={e => setSosReason(e.target.value)} placeholder="e.g. Professional not responding, safety concern..." rows={3} style={{ width: "100%", padding: "0.6rem", border: "1px solid var(--border)", borderRadius: "6px", fontFamily: "inherit", fontSize: "0.9rem" }} />
            </div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button onClick={() => setSosTarget(null)} className="btn-outline" disabled={sosBusy} style={{ flex: 1, padding: "0.75rem" }}>Cancel</button>
              <button onClick={confirmSos} disabled={sosBusy} className="btn-danger" style={{ flex: 1, padding: "0.75rem", background: "#DC2626", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: 700 }}>
                {sosBusy ? "Sending..." : "🆘 Send SOS"}
              </button>
            </div>
          </div>
        </div>
      )}
      <footer className="app-footer">
        <FooterMarquee />
        <div className="footer-inner footer-inner-row">
          <div className="footer-brand-col">
            <span className="footer-logo">🏠 GharMitra</span>
          </div>
          <div className="footer-links-col">
            <a href="/privacy" className="footer-link">Privacy</a>
            <span className="footer-sep">·</span>
            <a href="/terms" className="footer-link">Terms</a>
            <span className="footer-sep">·</span>
            <a href="/contact" className="footer-link">Contact</a>
          </div>
          <div className="footer-social-col">
            <SocialLinks />
          </div>
          <div className="footer-copy-col">
            © 2026 GharMitra
          </div>
        </div>
      </footer>
    </div>
  );
}

function CancelBookingModal({ booking, onConfirm, onClose }: { booking: BookingDto; onConfirm: (reason: string) => Promise<void>; onClose: () => void; }) {
  const [reason, setReason] = useState("Customer cancelled");
  const [busy, setBusy] = useState(false);
  const hoursUntil = (new Date(booking.scheduledStartUtc).getTime() - Date.now()) / (1000 * 60 * 60);
  let refundLabel = ""; let refundAmount = 0; let canRefund = false; let refundColor = "#6B7280";
  if (booking.paymentStatus !== "Paid") { refundLabel = "No refund (booking not paid)"; canRefund = false; }
  else if (hoursUntil >= 24) { refundAmount = booking.totalAmount; refundLabel = `Full refund: ₹${refundAmount.toFixed(2)} (more than 24h before service)`; canRefund = true; refundColor = "#059669"; }
  else if (hoursUntil > 0) { refundAmount = Math.round(booking.totalAmount * 0.5 * 100) / 100; refundLabel = `50% refund: ₹${refundAmount.toFixed(2)} (less than 24h before service)`; canRefund = true; refundColor = "#D97706"; }
  else { refundLabel = "No refund (service has already started)"; canRefund = false; refundColor = "#DC2626"; }
  async function handleConfirm() { setBusy(true); try { await onConfirm(reason); } finally { setBusy(false); } }
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: "500px" }}>
        <h2 style={{ marginBottom: "0.5rem" }}>Cancel Booking?</h2>
        <p style={{ color: "var(--text-muted)", marginBottom: "1rem", fontSize: "0.9rem" }}>{booking.bookingNumber} · {booking.serviceName}</p>
        <div style={{ padding: "1rem", borderRadius: "8px", background: canRefund ? "#F0FDF4" : "#FEF2F2", border: `1px solid ${refundColor}`, marginBottom: "1rem" }}>
          <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "4px" }}>Refund preview</div>
          <div style={{ fontSize: "1rem", fontWeight: 600, color: refundColor }}>{refundLabel}</div>
        </div>
        <div style={{ marginBottom: "1rem" }}>
          <label style={{ fontSize: "0.85rem", fontWeight: 500, display: "block", marginBottom: "0.35rem" }}>Reason (optional)</label>
          <textarea value={reason} onChange={e => setReason(e.target.value)} rows={2} style={{ width: "100%", padding: "0.6rem", border: "1px solid var(--border)", borderRadius: "6px", fontFamily: "inherit", fontSize: "0.9rem", resize: "vertical" }} />
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button onClick={onClose} className="btn-outline" disabled={busy} style={{ flex: 1, padding: "0.75rem" }}>Keep booking</button>
          <button onClick={handleConfirm} disabled={busy} className="btn-danger" style={{ flex: 1, padding: "0.75rem" }}>{busy ? "Cancelling..." : canRefund ? `Cancel & Refund ₹${refundAmount.toFixed(2)}` : "Cancel booking"}</button>
        </div>
      </div>
    </div>
  );
}
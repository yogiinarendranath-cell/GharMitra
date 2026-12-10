const CUSTOMER_APP = "https://gharmitra-customer.vercel.app";
const PARTNER_APP = "https://gharmitra-partner.vercel.app";
const ADMIN_APP = "https://gharmitra-admin.vercel.app";

const SERVICES = [
  { name: "Deep Home Cleaning", price: 399, duration: 180, emoji: "🧹", desc: "Top-to-bottom deep clean" },
  { name: "Standard Home Cleaning", price: 149, duration: 60, emoji: "🏠", desc: "Regular upkeep cleaning" },
  { name: "Kitchen Cleaning", price: 199, duration: 60, emoji: "🍳", desc: "Grease-free, spotless kitchen" },
  { name: "Utensil Washing", price: 99, duration: 45, emoji: "🍽️", desc: "Hand-washed, dried, put away" },
  { name: "Laundry & Folding", price: 199, duration: 60, emoji: "👕", desc: "Wash, dry, fold, organized" },
  { name: "Home Cook (2 Hours)", price: 299, duration: 120, emoji: "👨‍🍳", desc: "Fresh home-cooked meals" },
];

export default function App() {
  return (
    <div className="landing-container">
      <header className="landing-header">
        <div className="header-inner">
          <a href="#" className="landing-logo">🏠 GharMitra</a>
          <nav className="landing-nav">
            <a href="#services">Services</a>
            <a href="#how">How it works</a>
            <a href="#why">Why us</a>
          </nav>
        </div>
      </header>

      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-badge">✨ Trusted home services in Pune</div>
          <h1 className="hero-title">
            Your home, <span className="hero-accent">professionally</span> cared for.
          </h1>
          <p className="hero-subtitle">
            Verified professionals. Transparent pricing. Fair refunds. Schedule cleaning,
            cooking, and laundry with people you can trust.
          </p>

          <div className="hero-ctas">
            <a href={CUSTOMER_APP} className="btn-cta-primary">
              Book a Service →
            </a>
            <a href="#services" className="btn-cta-secondary">
              See Services
            </a>
          </div>

          <div className="hero-trust">
            <div className="trust-item">✅ Aadhaar-verified pros</div>
            <div className="trust-item">💰 Fixed, upfront pricing</div>
            <div className="trust-item">↩️ 24h refund policy</div>
          </div>
        </div>
      </section>

      <section id="services" className="services-section">
        <h2 className="section-title">Our Services</h2>
        <p className="section-subtitle">From ₹99. Book in 60 seconds.</p>

        <div className="services-grid">
          {SERVICES.map((s) => (
            <a href={CUSTOMER_APP} key={s.name} className="service-card">
              <div className="service-emoji">{s.emoji}</div>
              <h3>{s.name}</h3>
              <p className="service-desc">{s.desc}</p>
              <div className="service-meta">
                <span className="service-price">From ₹{s.price}</span>
                <span className="service-duration">{s.duration} min</span>
              </div>
            </a>
          ))}
        </div>
      </section>

      <section id="how" className="how-section">
        <h2 className="section-title">How it works</h2>
        <div className="how-grid">
          <div className="how-step">
            <div className="how-number">1</div>
            <h3>Book online</h3>
            <p>Choose your service, pick a time, pay securely with Razorpay.</p>
          </div>
          <div className="how-step">
            <div className="how-number">2</div>
            <h3>Get matched</h3>
            <p>We assign a verified professional for your scheduled slot.</p>
          </div>
          <div className="how-step">
            <div className="how-number">3</div>
            <h3>Relax</h3>
            <p>Your pro arrives on time. Track status live. Rate after completion.</p>
          </div>
        </div>
      </section>

      <section id="why" className="why-section">
        <h2 className="section-title">Why GharMitra</h2>
        <div className="why-grid">
          <div className="why-card">
            <div className="why-icon">🛡️</div>
            <h3>Verified professionals</h3>
            <p>Every professional goes through Aadhaar verification and admin approval before their first job.</p>
          </div>
          <div className="why-card">
            <div className="why-icon">💎</div>
            <h3>Transparent refunds</h3>
            <p>See the exact refund amount before you cancel. 100% if 24h+ ahead, 50% otherwise. No surprises.</p>
          </div>
          <div className="why-card">
            <div className="why-icon">🤝</div>
            <h3>Fair for everyone</h3>
            <p>No lead fees for professionals. No hidden charges for customers. Everyone keeps what they earn.</p>
          </div>
        </div>
      </section>

      <section className="portals-section">
        <h2 className="section-title">Three portals. One platform.</h2>
        <p className="section-subtitle">Whether you're a customer, partner, or admin — there's a home for you.</p>

        <div className="portals-grid">
          <a href={CUSTOMER_APP} className="portal-card portal-customer">
            <div className="portal-icon">👤</div>
            <h3>For Customers</h3>
            <p>Book trusted home services in Pune. Track your pro live. Pay securely.</p>
            <span className="portal-link">Open Customer App →</span>
          </a>

          <a href={PARTNER_APP} className="portal-card portal-partner">
            <div className="portal-icon">🧑‍🔧</div>
            <h3>For Partners</h3>
            <p>Accept jobs, manage your schedule, track earnings. No lead fees, ever.</p>
            <span className="portal-link">Open Partner Portal →</span>
          </a>

          <a href={ADMIN_APP} className="portal-card portal-admin">
            <div className="portal-icon">🛠️</div>
            <h3>For Admins</h3>
            <p>Manage bookings, verify pros, issue refunds, track revenue in real time.</p>
            <span className="portal-link">Open Admin Panel →</span>
          </a>
        </div>
      </section>

      <section className="final-cta-section">
        <h2>Ready to book your first service?</h2>
        <p>Verified pros. Fair pricing. Refunds you can count on.</p>
        <a href={CUSTOMER_APP} className="btn-cta-primary btn-cta-large">
          Get started →
        </a>
      </section>

      <footer className="landing-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <div className="footer-logo">🏠 GharMitra</div>
            <p className="footer-tagline">The trusted marketplace for home services in Pune.</p>
          </div>
          <div className="footer-links">
            <a href="https://gharmitra-customer.vercel.app/terms">Terms of Service</a>
            <a href="https://gharmitra-customer.vercel.app/privacy">Privacy Policy</a>
            <a href="mailto:support@gharmitra.in">Contact</a>
          </div>
          <div className="footer-bottom">© 2026 GharMitra. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
}
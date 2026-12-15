export default function FooterMarquee() {
  const items = [
    { icon: "🍳", text: "Kitchen Cleaning" },
    { icon: "👕", text: "Laundry & Folding" },
    { icon: "🍲", text: "Home Cook" },
    { icon: "↩️", text: "24h Refund Policy" },
    { icon: "💰", text: "Fixed Transparent Pricing" },
    { icon: "🔁", text: "Weekly · Monthly Recurring" },
    { icon: "🆘", text: "SOS Safety Button" },
    { icon: "✅", text: "Aadhaar-Verified Pros" },
  ];

  // Double the list so the scroll loop is seamless
  const doubled = [...items, ...items];

  return (
    <div className="footer-marquee" aria-hidden="true">
      <div className="footer-marquee-track">
        {doubled.map((item, i) => (
          <span key={i} className="footer-marquee-item">
            <span className="footer-marquee-icon">{item.icon}</span>
            <span>{item.text}</span>
            <span className="footer-marquee-dot">•</span>
          </span>
        ))}
      </div>
    </div>
  );
}
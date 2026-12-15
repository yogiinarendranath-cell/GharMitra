const ITEMS = [
  { icon: "✅", text: "Aadhaar-verified professionals" },
  { icon: "🏠", text: "Home Cleaning" },
  { icon: "🍳", text: "Kitchen Cleaning" },
  { icon: "👕", text: "Laundry & Folding" },
  { icon: "👨‍🍳", text: "Home Cook" },
  { icon: "🛡️", text: "24h Refund Policy" },
  { icon: "💰", text: "Fixed Transparent Pricing" },
  { icon: "🔁", text: "Weekly · Monthly Recurring" },
  { icon: "🆘", text: "SOS Safety Button" },
  { icon: "📄", text: "Instant Invoice Download" },
];

export default function FooterMarquee() {
  return (
    <div className="footer-marquee" aria-hidden="true">
      <div className="footer-marquee-track">
        {[...ITEMS, ...ITEMS].map((item, i) => (
          <span key={i} className="footer-marquee-item">
            <span className="footer-marquee-icon">{item.icon}</span>
            <span>{item.text}</span>
            <span className="footer-marquee-dot">·</span>
          </span>
        ))}
      </div>
    </div>
  );
}

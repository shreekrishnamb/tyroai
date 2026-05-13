export default function Footer() {
  return (
    <footer
      style={{
        background: "linear-gradient(90deg, #1d4ed8 0%, #2563eb 50%, #1e40af 100%)",
      }}
      className="sticky bottom-0 z-50 w-full py-2 px-4 sm:py-4 sm:px-6 shadow-[0_-4px_16px_rgba(37,99,235,0.25)]"
    >
      <style>{`
        @keyframes whatsapp-glow {
          0%   { box-shadow: 0 0 0 0 rgba(37,211,102,0.8); }
          60%  { box-shadow: 0 0 0 16px rgba(37,211,102,0); }
          100% { box-shadow: 0 0 0 0 rgba(37,211,102,0); }
        }
        .wa-btn { animation: whatsapp-glow 1.8s infinite; }
        .wa-btn:hover { transform: scale(1.07); }
      `}</style>

      <div className="max-w-7xl mx-auto flex flex-row items-center justify-between gap-2 text-white">
        {/* Brand — hidden label on mobile, show full on sm+ */}
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="hidden sm:inline-flex items-center rounded-full bg-white/20 backdrop-blur px-2 py-0.5 text-[10px] font-bold tracking-widest uppercase text-white border border-white/30 shrink-0">
            Demo
          </span>
          <span className="font-bold text-xs sm:text-base tracking-tight truncate">
            <span className="hidden sm:inline">Greennetspark Software solutions</span>
            <span className="sm:hidden">Greennetspark</span>
          </span>
        </div>

        {/* Contact CTA — only on sm+ */}
        <p className="hidden sm:block text-center text-sm text-white/90 px-2">
          Need a <span className="font-semibold text-white">college / university complete project</span> or{" "}
          <span className="font-semibold text-white">research paper</span>
        </p>

        {/* WhatsApp Button — compact on mobile */}
        <a
          href="https://wa.me/+918073385724"
          target="_blank"
          rel="noopener noreferrer"
          className="wa-btn shrink-0"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            background: "linear-gradient(135deg, #25D366 0%, #128C7E 100%)",
            color: "#fff",
            fontWeight: "800",
            textDecoration: "none",
            letterSpacing: "0.03em",
            transition: "transform 0.15s",
            whiteSpace: "nowrap",
            borderRadius: "999px",
            padding: "7px 14px",
            fontSize: "0.8rem",
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 32 32"
            width="18"
            height="18"
            fill="white"
            style={{ flexShrink: 0 }}
          >
            <path d="M16.003 2.667C8.64 2.667 2.667 8.64 2.667 16c0 2.347.632 4.64 1.832 6.651L2.667 29.333l6.88-1.8A13.267 13.267 0 0 0 16.003 29.333C23.36 29.333 29.333 23.36 29.333 16S23.36 2.667 16.003 2.667zm0 24A10.6 10.6 0 0 1 10.4 25.12l-.373-.221-3.88 1.013 1.04-3.773-.24-.387A10.587 10.587 0 0 1 5.333 16c0-5.88 4.787-10.667 10.667-10.667S26.667 10.12 26.667 16 21.88 26.667 16.003 26.667zm5.84-7.973c-.32-.16-1.893-.933-2.187-1.04-.293-.107-.507-.16-.72.16-.213.32-.827 1.04-.987 1.253-.16.213-.347.24-.667.08-.32-.16-1.347-.493-2.56-1.573-.947-.84-1.587-1.88-1.773-2.2-.187-.32-.02-.493.14-.653.147-.147.32-.373.48-.56.16-.187.213-.32.32-.533.107-.213.053-.4-.027-.56-.08-.16-.72-1.733-.987-2.373-.267-.64-.533-.547-.72-.547h-.613c-.213 0-.56.08-.853.4s-1.12 1.093-1.12 2.667 1.147 3.093 1.307 3.307c.16.213 2.253 3.44 5.467 4.827.747.32 1.333.507 1.787.653.747.24 1.427.2 1.96.12.6-.093 1.893-.773 2.16-1.52.267-.747.267-1.387.187-1.52-.08-.133-.293-.213-.613-.373z" />
          </svg>
          Contact Us
        </a>
      </div>
    </footer>
  );
}

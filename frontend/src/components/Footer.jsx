import { Link } from "react-router-dom";

const links = {
  School: [
    { label: "About Us", to: "/about" },
    { label: "Gallery", to: "/gallery" },
    { label: "Admissions", to: "/contact" },
    { label: "Staff Login", to: "/login" },
  ],
  Contact: [
    { label: "Vapi, Gujarat 396191", to: null },
    { label: "+91 98765 43210", to: null },
    { label: "info@gandhividhyalaya.in", to: null },
  ],
};

export default function Footer() {
  return (
    <footer className="bg-[#050810] border-t border-white/[0.05]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
                <span className="text-white font-bold text-sm">GV</span>
              </div>
              <div>
                <p className="text-white font-semibold text-sm">Gandhi Vidhyalaya</p>
                <p className="text-white/30 text-[10px] tracking-widest uppercase">Est. 1965</p>
              </div>
            </div>
            <p className="text-white/40 text-sm leading-relaxed max-w-xs">
              Shaping futures with knowledge, values, and excellence. A legacy of education in Vapi, Gujarat.
            </p>
          </div>

          {/* Links */}
          {Object.entries(links).map(([section, items]) => (
            <div key={section}>
              <p className="text-white/30 text-[10px] tracking-widest uppercase font-medium mb-5">
                {section}
              </p>
              <ul className="space-y-3">
                {items.map((item) => (
                  <li key={item.label}>
                    {item.to ? (
                      <Link
                        to={item.to}
                        className="text-white/50 hover:text-white/90 text-sm transition-colors duration-200"
                      >
                        {item.label}
                      </Link>
                    ) : (
                      <span className="text-white/50 text-sm">{item.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 pt-8 border-t border-white/[0.05] flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-white/20 text-xs">
            © {new Date().getFullYear()} Gandhi Vidhyalaya. All rights reserved.
          </p>
          <p className="text-white/20 text-xs">
            Vapi, Gujarat, India
          </p>
        </div>
      </div>
    </footer>
  );
}

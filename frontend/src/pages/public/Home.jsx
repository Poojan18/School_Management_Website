import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import Reveal from "../../components/Reveal";

// ─── Data ────────────────────────────────────────────────────────────────────

const stats = [
  { value: "58+", label: "Years of Excellence" },
  { value: "2400+", label: "Alumni Worldwide" },
  { value: "120+", label: "Qualified Teachers" },
  { value: "98%", label: "Board Pass Rate" },
];

const features = [
  {
    icon: "◈",
    title: "Academic Excellence",
    desc: "Rigorous curriculum aligned with national standards, focused on conceptual clarity and critical thinking.",
    accent: "from-amber-400/20 to-orange-500/5",
    border: "border-amber-500/20",
  },
  {
    icon: "◉",
    title: "Holistic Development",
    desc: "Sports, arts, music, and cultural programs that shape well-rounded, confident individuals.",
    accent: "from-sky-400/20 to-blue-600/5",
    border: "border-sky-500/20",
  },
  {
    icon: "◎",
    title: "Modern Infrastructure",
    desc: "State-of-the-art labs, library, and digital classrooms providing the best learning environment.",
    accent: "from-emerald-400/20 to-teal-600/5",
    border: "border-emerald-500/20",
  },
  {
    icon: "◆",
    title: "Experienced Faculty",
    desc: "Over 120 dedicated educators with deep subject expertise and a passion for nurturing talent.",
    accent: "from-violet-400/20 to-purple-600/5",
    border: "border-violet-500/20",
  },
  {
    icon: "◇",
    title: "Values & Ethics",
    desc: "Rooted in the teachings of Mahatma Gandhi — truth, non-violence, and service to society.",
    accent: "from-rose-400/20 to-pink-600/5",
    border: "border-rose-500/20",
  },
  {
    icon: "◐",
    title: "Parent Partnership",
    desc: "Transparent communication and active involvement of parents in every child's educational journey.",
    accent: "from-orange-400/20 to-amber-600/5",
    border: "border-orange-500/20",
  },
];

const testimonials = [
  {
    name: "Anjali Mehta",
    year: "Alumna, Batch 2010",
    quote:
      "Gandhi Vidhyalaya didn't just teach me subjects — it taught me how to think, how to be resilient, and how to lead. The values I learned here guide me every day.",
  },
  {
    name: "Priyesh Patel",
    year: "Parent",
    quote:
      "The teachers here genuinely care. My daughter went from shy and hesitant to confident and curious. The school's culture is unlike anything we've seen.",
  },
  {
    name: "Ravi Desai",
    year: "Alumnus, Batch 2003",
    quote:
      "Sixty years of excellence is no accident. The discipline, the curriculum, and the community here are extraordinary. I send my own children here now.",
  },
];

// ─── Animated counter hook ───────────────────────────────────────────────────

function useCountUp(target, duration = 1800, start = false) {
  const [count, setCount] = useState(0);
  const numTarget = parseInt(target.replace(/\D/g, ""));
  const suffix = target.replace(/[0-9]/g, "");

  useEffect(() => {
    if (!start) return;
    let startTime = null;
    const step = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(ease * numTarget));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [start, numTarget, duration]);

  return count + suffix;
}

function StatCard({ value, label, index }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const counted = useCountUp(value, 1600, visible);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
      { threshold: 0.5 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6, delay: index * 0.1, ease: [0.22, 1, 0.36, 1] }}
      className="text-center"
    >
      <p className="text-3xl sm:text-4xl font-bold text-white tracking-tight">{counted}</p>
      <p className="text-white/40 text-sm mt-1">{label}</p>
    </motion.div>
  );
}

// ─── Particle dots for hero background ──────────────────────────────────────

function HeroParticles() {
  const dots = Array.from({ length: 60 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 2 + 1,
    delay: Math.random() * 4,
    duration: Math.random() * 4 + 4,
  }));

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {dots.map((dot) => (
        <motion.div
          key={dot.id}
          className="absolute rounded-full bg-amber-400/30"
          style={{
            left: `${dot.x}%`,
            top: `${dot.y}%`,
            width: dot.size,
            height: dot.size,
          }}
          animate={{ opacity: [0.1, 0.6, 0.1], scale: [1, 1.4, 1] }}
          transition={{
            duration: dot.duration,
            delay: dot.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

// ─── Testimonial carousel ─────────────────────────────────────────────────────

function Testimonials() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setActive((p) => (p + 1) % testimonials.length), 5000);
    return () => clearInterval(t);
  }, []);

  return (
    <section className="py-28 px-5 sm:px-8 bg-[#060a12]">
      <div className="max-w-4xl mx-auto">
        <Reveal>
          <p className="text-center text-white/30 text-[10px] tracking-widest uppercase mb-3">
            Voices
          </p>
          <h2 className="text-center text-3xl sm:text-4xl font-bold text-white mb-16 tracking-tight">
            What our community says
          </h2>
        </Reveal>

        <div className="relative min-h-[220px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="text-center px-4"
            >
              <p className="text-white/70 text-lg sm:text-xl leading-relaxed font-light mb-8 italic">
                "{testimonials[active].quote}"
              </p>
              <p className="text-white font-semibold text-sm">{testimonials[active].name}</p>
              <p className="text-white/30 text-xs mt-1">{testimonials[active].year}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Dots */}
        <div className="flex justify-center gap-2 mt-10">
          {testimonials.map((_, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              className={`transition-all duration-300 rounded-full ${
                i === active ? "w-6 h-1.5 bg-amber-400" : "w-1.5 h-1.5 bg-white/20 hover:bg-white/40"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Main Home Page ───────────────────────────────────────────────────────────

export default function Home() {
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroY = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  return (
    <main className="bg-[#080c14] min-h-screen">

      {/* ── HERO ──────────────────────────────────────────────────────── */}
      <section
        ref={heroRef}
        className="relative min-h-screen flex items-center overflow-hidden"
      >
        {/* Radial glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-[600px] h-[600px] bg-amber-500/[0.06] rounded-full blur-[120px]" />
          <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-sky-500/[0.05] rounded-full blur-[100px]" />
        </div>

        {/* Grid overlay */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />

        <HeroParticles />

        <motion.div
          style={{ y: heroY, opacity: heroOpacity }}
          className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pt-28 pb-20 w-full"
        >
          <div className="max-w-3xl">
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 rounded-full px-4 py-1.5 mb-8"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              <span className="text-amber-400/90 text-xs font-medium tracking-wide">
                Admissions Open 2025–26
              </span>
            </motion.div>

            {/* Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white leading-[1.05] tracking-tight mb-6"
            >
              Where Knowledge
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-400">
                Meets Character.
              </span>
            </motion.h1>

            {/* Subheading */}
            <motion.p
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="text-white/50 text-lg sm:text-xl leading-relaxed max-w-xl mb-10"
            >
              Gandhi Vidhyalaya has shaped confident, compassionate leaders since 1965.
              A legacy of academic excellence and values-based education in Vapi, Gujarat.
            </motion.p>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              className="flex flex-col sm:flex-row gap-4"
            >
              <Link
                to="/contact"
                className="group inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-black font-semibold px-7 py-3.5 rounded-xl transition-all duration-200 hover:shadow-xl hover:shadow-amber-500/25 active:scale-95 text-sm"
              >
                Apply for Admission
                <span className="group-hover:translate-x-0.5 transition-transform">→</span>
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center justify-center gap-2 border border-white/10 hover:border-white/20 text-white/70 hover:text-white px-7 py-3.5 rounded-xl transition-all duration-200 text-sm"
              >
                Learn About Us
              </Link>
            </motion.div>
          </div>

          {/* Floating info cards — desktop only */}
          <div className="hidden lg:block absolute right-8 top-1/2 -translate-y-1/2 space-y-4">
            {[
              { label: "SSC Result 2024", value: "98.2%", sub: "Board Pass Rate" },
              { label: "Founded", value: "1965", sub: "59 years of legacy" },
              { label: "Students", value: "3,200+", sub: "Currently enrolled" },
            ].map((card, i) => (
              <motion.div
                key={card.label}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7, delay: 0.5 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
                className="bg-white/[0.04] backdrop-blur border border-white/[0.07] rounded-2xl px-5 py-4 w-[200px]"
              >
                <p className="text-white/30 text-[10px] uppercase tracking-wider mb-1">{card.label}</p>
                <p className="text-white text-2xl font-bold tracking-tight">{card.value}</p>
                <p className="text-white/30 text-xs mt-0.5">{card.sub}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
        >
          <span className="text-white/20 text-[10px] tracking-widest uppercase">Scroll</span>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
            className="w-px h-8 bg-gradient-to-b from-white/20 to-transparent"
          />
        </motion.div>
      </section>

      {/* ── STATS BAR ─────────────────────────────────────────────────── */}
      <section className="border-y border-white/[0.05] bg-white/[0.02]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((s, i) => (
            <StatCard key={s.label} value={s.value} label={s.label} index={i} />
          ))}
        </div>
      </section>

      {/* ── ABOUT STRIP ───────────────────────────────────────────────── */}
      <section className="py-28 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Text */}
          <div>
            <Reveal>
              <p className="text-white/30 text-[10px] tracking-widest uppercase mb-4">
                Our Story
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <h2 className="text-3xl sm:text-4xl font-bold text-white leading-tight tracking-tight mb-6">
                A school built on values,
                <br />
                not just results.
              </h2>
            </Reveal>
            <Reveal delay={0.2}>
              <p className="text-white/50 leading-relaxed mb-5">
                Founded in 1965, Gandhi Vidhyalaya has been Vapi's most trusted educational institution
                for nearly six decades. Named after the Father of the Nation, our school embodies his
                philosophy — truth, simplicity, and service.
              </p>
            </Reveal>
            <Reveal delay={0.3}>
              <p className="text-white/50 leading-relaxed mb-8">
                We don't just prepare students for exams. We prepare them for life — with strong
                academics, rich co-curricular activities, and a culture that celebrates every child's
                unique potential.
              </p>
            </Reveal>
            <Reveal delay={0.4}>
              <Link
                to="/about"
                className="inline-flex items-center gap-2 text-amber-400 hover:text-amber-300 text-sm font-medium transition-colors group"
              >
                Read our full story
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </Link>
            </Reveal>
          </div>

          {/* Image / decorative */}
          <Reveal delay={0.15} y={40}>
            <div className="relative">
              <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-white/[0.03] border border-white/[0.07]">
                <img
                  src="/school.jpg"
                  alt="Gandhi Vidhyalaya campus"
                  className="w-full h-full object-cover opacity-80"
                  onError={(e) => {
                    // Fallback if image not present
                    e.target.parentNode.innerHTML = `
                      <div class="w-full h-full flex flex-col items-center justify-center gap-4">
                        <div class="text-6xl opacity-20">🏫</div>
                        <p class="text-white/20 text-sm">Campus photo coming soon</p>
                      </div>
                    `;
                  }}
                />
              </div>
              {/* Floating accent */}
              <div className="absolute -bottom-5 -left-5 bg-amber-500/10 border border-amber-500/20 rounded-2xl px-6 py-4 backdrop-blur">
                <p className="text-amber-400 text-2xl font-bold">CBSE</p>
                <p className="text-white/40 text-xs mt-0.5">Affiliated School</p>
              </div>
              {/* Corner glow */}
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── FEATURES GRID ─────────────────────────────────────────────── */}
      <section className="py-28 px-5 sm:px-8 bg-[#060a12]">
        <div className="max-w-7xl mx-auto">
          <Reveal>
            <p className="text-center text-white/30 text-[10px] tracking-widest uppercase mb-3">
              Why Choose Us
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="text-center text-3xl sm:text-4xl font-bold text-white mb-4 tracking-tight">
              Everything a child needs to thrive
            </h2>
          </Reveal>
          <Reveal delay={0.15}>
            <p className="text-center text-white/40 max-w-xl mx-auto mb-16 text-sm leading-relaxed">
              From world-class academics to character building — we cover every dimension of a child's growth.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.6, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                className={`relative bg-gradient-to-br ${f.accent} border ${f.border} rounded-2xl p-6 cursor-default`}
              >
                <span className="text-2xl text-white/20 mb-4 block">{f.icon}</span>
                <h3 className="text-white font-semibold text-base mb-2">{f.title}</h3>
                <p className="text-white/45 text-sm leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ──────────────────────────────────────────────── */}
      <Testimonials />

      {/* ── CTA BAND ──────────────────────────────────────────────────── */}
      <section className="py-28 px-5 sm:px-8">
        <div className="max-w-4xl mx-auto">
          <Reveal>
            <div className="relative bg-gradient-to-br from-amber-500/10 to-orange-500/5 border border-amber-500/20 rounded-3xl px-8 sm:px-16 py-16 text-center overflow-hidden">
              {/* Glow */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 bg-amber-500/10 blur-3xl" />
              </div>

              <p className="text-amber-400/80 text-[10px] tracking-widest uppercase mb-4 relative z-10">
                Admissions 2025–26
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-white mb-5 tracking-tight relative z-10">
                Ready to be part of our legacy?
              </h2>
              <p className="text-white/50 max-w-lg mx-auto mb-10 text-sm leading-relaxed relative z-10">
                Seats are limited. Submit an enquiry today and our admissions team will guide you through every step.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center relative z-10">
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-black font-semibold px-8 py-3.5 rounded-xl transition-all duration-200 hover:shadow-xl hover:shadow-amber-500/30 active:scale-95 text-sm"
                >
                  Send an Enquiry
                </Link>
                <a
                  href="tel:+919876543210"
                  className="inline-flex items-center justify-center gap-2 border border-white/10 hover:border-white/20 text-white/70 hover:text-white px-8 py-3.5 rounded-xl transition-all duration-200 text-sm"
                >
                  Call Us Directly
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

    </main>
  );
}

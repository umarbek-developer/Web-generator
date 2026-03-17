import React, { useMemo } from 'react';
import { SiteControls, SiteSection } from '@workspace/api-client-react';

interface SitePreviewProps {
  sections: SiteSection[];
  controls: SiteControls;
  isRegeneratingSectionId?: string | null;
}

function hexToRgb(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `${r},${g},${b}`;
}

function parseLines(content: string): string[] {
  return content.split(/\n|•|✓|→|➤|-\s/).map(s => s.trim()).filter(Boolean);
}

function parseParagraphs(content: string): string[] {
  return content.split(/\n{2,}/).map(s => s.trim()).filter(Boolean);
}

// Determine if text looks like a list
function isList(content: string) {
  const lines = content.split('\n').filter(Boolean);
  return lines.length >= 3 && lines.length <= 12;
}

function getGradient(primary: string, dark: boolean) {
  if (dark) return `linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)`;
  return `linear-gradient(135deg, ${primary}18 0%, ${primary}08 40%, #f8faff 100%)`;
}

function getCardBg(dark: boolean) {
  return dark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.9)';
}

function getCardBorder(primary: string, dark: boolean) {
  return dark ? `1px solid rgba(255,255,255,0.08)` : `1px solid ${primary}20`;
}

const SECTION_ICONS: Record<string, string[]> = {
  features: ['⚡', '🎯', '🚀', '💡', '🛡️', '✨', '🔥', '🌟', '💎', '🔑'],
  faq: ['❓', '💬', '📌', '🔍', '📖', '💡'],
  testimonials: ['⭐', '🌟', '💫', '✨', '🏆'],
  services: ['🎨', '💻', '📱', '🔧', '🚀', '💡'],
  gallery: ['🖼️', '📸', '🎭', '🎨', '🌅', '🏔️'],
};

export function SitePreview({ sections, controls, isRegeneratingSectionId }: SitePreviewProps) {
  const visibleSections = useMemo(() => {
    return sections.filter(s => s.visible).sort((a, b) => a.order - b.order);
  }, [sections]);

  const { primaryColor: primary, fontFamily, layout, darkMode: dark } = controls;
  const rgb = hexToRgb(primary.startsWith('#') ? primary : '#6366f1');

  const bg = dark ? '#0f172a' : '#ffffff';
  const fg = dark ? '#f1f5f9' : '#0f172a';
  const muted = dark ? '#94a3b8' : '#64748b';
  const subtle = dark ? '#1e293b' : '#f8fafc';
  const border = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
  const fontMap: Record<string, string> = {
    'Inter': "'Inter', sans-serif",
    'Playfair Display': "'Playfair Display', serif",
    'Roboto': "'Roboto', sans-serif",
    'Montserrat': "'Montserrat', sans-serif",
    'Georgia': "Georgia, serif",
  };
  const font = fontMap[fontFamily] || "'Inter', sans-serif";

  const isBold = layout === 'bold';
  const isClassic = layout === 'classic';
  const isMinimal = layout === 'minimal';
  const isModern = layout === 'modern';

  const radius = isBold ? '0px' : isMinimal ? '4px' : isClassic ? '8px' : '16px';
  const cardRadius = isBold ? '0px' : isMinimal ? '6px' : '12px';

  // Site name from first section or fallback
  const siteName = sections[0]?.title?.split(' ').slice(0, 2).join(' ') || 'My Site';
  const navLinks = visibleSections.filter(s => s.type !== 'footer' && s.type !== 'hero').slice(0, 5);

  const containerStyle: React.CSSProperties = {
    background: bg,
    color: fg,
    fontFamily: font,
    minHeight: '100%',
    width: '100%',
  };

  function renderSection(section: SiteSection, idx: number) {
    const isRegen = isRegeneratingSectionId === section.id;
    const content = section.content || '';
    const lines = parseLines(content);
    const paras = parseParagraphs(content);

    const wrapStyle: React.CSSProperties = {
      position: 'relative',
      transition: 'all 0.3s ease',
      opacity: isRegen ? 0.4 : 1,
    };

    const regenOverlay = isRegen ? (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}>
        <div style={{ background: bg, border: `1px solid ${border}`, borderRadius: '999px', padding: '8px 20px', fontSize: '13px', fontWeight: 600, display: 'flex', gap: 8, alignItems: 'center', boxShadow: '0 4px 24px rgba(0,0,0,0.12)' }}>
          <span style={{ display: 'inline-block', width: 14, height: 14, border: `2px solid ${primary}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
          Regenerating...
        </div>
      </div>
    ) : null;

    // ─── HERO ───────────────────────────────────────────────────────────────
    if (section.type === 'hero') {
      const heroText = paras[0] || content.substring(0, 200);
      return (
        <div key={section.id} style={wrapStyle}>
          {regenOverlay}
          <div style={{
            background: dark
              ? `linear-gradient(135deg, #0f172a 0%, #1e1b4b 60%, #0f172a 100%)`
              : `linear-gradient(135deg, ${primary}14 0%, ${primary}22 40%, #f0f4ff 100%)`,
            padding: isBold ? '100px 48px' : '80px 48px',
            textAlign: 'center',
            position: 'relative',
            overflow: 'hidden',
          }}>
            {/* Decorative blobs */}
            <div style={{ position: 'absolute', top: -80, right: -80, width: 320, height: 320, borderRadius: '50%', background: `${primary}20`, filter: 'blur(60px)' }} />
            <div style={{ position: 'absolute', bottom: -60, left: -60, width: 240, height: 240, borderRadius: '50%', background: `${primary}15`, filter: 'blur(50px)' }} />

            <div style={{ position: 'relative', maxWidth: 700, margin: '0 auto' }}>
              {/* Badge */}
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: `${primary}18`, border: `1px solid ${primary}30`, color: primary, padding: '6px 16px', borderRadius: 999, fontSize: 13, fontWeight: 600, marginBottom: 24 }}>
                ✨ {section.title}
              </div>
              <h1 style={{ fontSize: 'clamp(2rem,4vw,3.5rem)', fontWeight: isBold ? 900 : 800, lineHeight: 1.1, color: fg, marginBottom: 20, letterSpacing: isMinimal ? '0.02em' : '-0.02em' }}>
                {section.title}
              </h1>
              <p style={{ fontSize: 18, lineHeight: 1.7, color: muted, marginBottom: 36, maxWidth: 560, margin: '0 auto 36px' }}>
                {heroText}
              </p>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button style={{ background: primary, color: '#fff', padding: isBold ? '16px 40px' : '14px 32px', borderRadius: isBold ? 0 : 999, fontWeight: 700, fontSize: 15, border: 'none', cursor: 'pointer', boxShadow: `0 4px 20px ${primary}50` }}>
                  Get Started
                </button>
                <button style={{ background: 'transparent', color: fg, padding: '14px 32px', borderRadius: isBold ? 0 : 999, fontWeight: 600, fontSize: 15, border: `2px solid ${border}`, cursor: 'pointer' }}>
                  Learn More ↓
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // ─── FEATURES ────────────────────────────────────────────────────────────
    if (section.type === 'features') {
      const items = isList(content) ? lines.slice(0, 9) : lines.slice(0, 6);
      const icons = SECTION_ICONS.features;
      const altBg = idx % 2 === 0 ? subtle : bg;
      return (
        <div key={section.id} style={{ ...wrapStyle, background: altBg }}>
          {regenOverlay}
          <div style={{ padding: '72px 48px' }}>
            <div style={{ textAlign: 'center', marginBottom: 52 }}>
              <div style={{ display: 'inline-block', background: `${primary}18`, color: primary, padding: '4px 14px', borderRadius: 999, fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 14 }}>Features</div>
              <h2 style={{ fontSize: 'clamp(1.6rem,3vw,2.4rem)', fontWeight: 800, color: fg, marginBottom: 14, letterSpacing: '-0.02em' }}>{section.title}</h2>
              {paras[0] && <p style={{ fontSize: 16, color: muted, maxWidth: 520, margin: '0 auto', lineHeight: 1.7 }}>{paras[0].substring(0, 150)}</p>}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 20, maxWidth: 960, margin: '0 auto' }}>
              {items.map((item, i) => (
                <div key={i} style={{
                  background: getCardBg(dark),
                  border: getCardBorder(primary, dark),
                  borderRadius: cardRadius,
                  padding: 28,
                  backdropFilter: 'blur(8px)',
                  boxShadow: dark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 4px 20px rgba(0,0,0,0.06)',
                  borderTop: isBold ? `4px solid ${primary}` : undefined,
                  transition: 'transform 0.2s',
                }}>
                  <div style={{ fontSize: 28, marginBottom: 14 }}>{icons[i % icons.length]}</div>
                  <p style={{ fontSize: 15, color: fg, fontWeight: 600, lineHeight: 1.5 }}>{item.substring(0, 80)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // ─── TESTIMONIALS ─────────────────────────────────────────────────────────
    if (section.type === 'testimonials') {
      const quotes = lines.slice(0, 4);
      const names = ['Alex M.', 'Sarah K.', 'David L.', 'Emma R.'];
      return (
        <div key={section.id} style={{ ...wrapStyle, background: dark ? '#0a0f1e' : `${primary}08` }}>
          {regenOverlay}
          <div style={{ padding: '72px 48px' }}>
            <div style={{ textAlign: 'center', marginBottom: 48 }}>
              <h2 style={{ fontSize: 'clamp(1.6rem,3vw,2.4rem)', fontWeight: 800, color: fg, marginBottom: 12 }}>{section.title}</h2>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 2 }}>{[...Array(5)].map((_, i) => <span key={i} style={{ color: '#f59e0b', fontSize: 20 }}>★</span>)}</div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 20, maxWidth: 960, margin: '0 auto' }}>
              {(quotes.length ? quotes : [content.substring(0, 180)]).slice(0, 4).map((quote, i) => (
                <div key={i} style={{
                  background: getCardBg(dark),
                  border: getCardBorder(primary, dark),
                  borderRadius: cardRadius,
                  padding: 28,
                  boxShadow: dark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 4px 16px rgba(0,0,0,0.07)',
                }}>
                  <div style={{ fontSize: 32, color: primary, marginBottom: 12, lineHeight: 1 }}>"</div>
                  <p style={{ fontSize: 15, color: fg, lineHeight: 1.7, marginBottom: 20 }}>{quote.substring(0, 160)}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: '50%', background: `linear-gradient(135deg,${primary},${primary}88)`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 14 }}>{names[i % names.length][0]}</div>
                    <div>
                      <div style={{ fontWeight: 700, color: fg, fontSize: 14 }}>{names[i % names.length]}</div>
                      <div style={{ fontSize: 12, color: muted }}>Verified Customer</div>
                    </div>
                    <div style={{ marginLeft: 'auto', display: 'flex', gap: 1 }}>{[...Array(5)].map((_, j) => <span key={j} style={{ color: '#f59e0b', fontSize: 13 }}>★</span>)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // ─── FAQ ──────────────────────────────────────────────────────────────────
    if (section.type === 'faq') {
      const items = lines.slice(0, 8);
      return (
        <div key={section.id} style={{ ...wrapStyle, background: bg }}>
          {regenOverlay}
          <div style={{ padding: '72px 48px' }}>
            <div style={{ textAlign: 'center', marginBottom: 48 }}>
              <div style={{ display: 'inline-block', background: `${primary}18`, color: primary, padding: '4px 14px', borderRadius: 999, fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 14 }}>FAQ</div>
              <h2 style={{ fontSize: 'clamp(1.6rem,3vw,2.4rem)', fontWeight: 800, color: fg }}>{section.title}</h2>
            </div>
            <div style={{ maxWidth: 720, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {(items.length ? items : [content]).slice(0, 8).map((item, i) => (
                <div key={i} style={{
                  background: getCardBg(dark),
                  border: `1px solid ${border}`,
                  borderRadius: cardRadius,
                  padding: '20px 24px',
                  display: 'flex',
                  gap: 16,
                  alignItems: 'flex-start',
                }}>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: `${primary}18`, color: primary, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, flexShrink: 0 }}>Q</div>
                  <p style={{ fontSize: 15, color: fg, lineHeight: 1.6 }}>{item.substring(0, 120)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // ─── CONTACT ─────────────────────────────────────────────────────────────
    if (section.type === 'contact') {
      return (
        <div key={section.id} style={{ ...wrapStyle, background: dark ? '#0a0f1e' : `${primary}06` }}>
          {regenOverlay}
          <div style={{ padding: '72px 48px' }}>
            <div style={{ maxWidth: 640, margin: '0 auto' }}>
              <div style={{ textAlign: 'center', marginBottom: 40 }}>
                <div style={{ display: 'inline-block', background: `${primary}18`, color: primary, padding: '4px 14px', borderRadius: 999, fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 14 }}>Contact</div>
                <h2 style={{ fontSize: 'clamp(1.6rem,3vw,2.4rem)', fontWeight: 800, color: fg, marginBottom: 12 }}>{section.title}</h2>
                <p style={{ color: muted, fontSize: 16, lineHeight: 1.7 }}>{content.substring(0, 160)}</p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[{ label: 'Full Name', type: 'text', placeholder: 'John Doe' }, { label: 'Email', type: 'email', placeholder: 'you@example.com' }, { label: 'Subject', type: 'text', placeholder: 'How can we help?' }].map(f => (
                  <div key={f.label}>
                    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: fg, marginBottom: 6 }}>{f.label}</label>
                    <input type={f.type} placeholder={f.placeholder} readOnly style={{ width: '100%', background: dark ? 'rgba(255,255,255,0.06)' : '#fff', border: `1.5px solid ${border}`, borderRadius: cardRadius, padding: '12px 16px', fontSize: 14, color: fg, outline: 'none', boxSizing: 'border-box' }} />
                  </div>
                ))}
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: fg, marginBottom: 6 }}>Message</label>
                  <textarea placeholder="Your message..." readOnly rows={4} style={{ width: '100%', background: dark ? 'rgba(255,255,255,0.06)' : '#fff', border: `1.5px solid ${border}`, borderRadius: cardRadius, padding: '12px 16px', fontSize: 14, color: fg, outline: 'none', resize: 'none', boxSizing: 'border-box' }} />
                </div>
                <button style={{ background: primary, color: '#fff', padding: '14px', borderRadius: isBold ? 0 : cardRadius, fontWeight: 700, fontSize: 15, border: 'none', cursor: 'pointer', boxShadow: `0 4px 16px ${primary}40`, marginTop: 4 }}>
                  Send Message →
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // ─── GALLERY ─────────────────────────────────────────────────────────────
    if (section.type === 'gallery') {
      const colors = [`${primary}30`, `${primary}20`, `${primary}40`, `${primary}15`, `${primary}35`, `${primary}25`];
      return (
        <div key={section.id} style={{ ...wrapStyle, background: subtle }}>
          {regenOverlay}
          <div style={{ padding: '72px 48px' }}>
            <div style={{ textAlign: 'center', marginBottom: 40 }}>
              <h2 style={{ fontSize: 'clamp(1.6rem,3vw,2.4rem)', fontWeight: 800, color: fg, marginBottom: 12 }}>{section.title}</h2>
              <p style={{ color: muted, fontSize: 16 }}>{content.substring(0, 100)}</p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, maxWidth: 900, margin: '0 auto' }}>
              {[...Array(6)].map((_, i) => (
                <div key={i} style={{
                  aspectRatio: i === 0 || i === 3 ? '4/3' : '1',
                  background: `linear-gradient(135deg,${colors[i]},${colors[(i + 3) % 6]})`,
                  borderRadius: cardRadius,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 32,
                  border: `1px solid ${border}`,
                }}>
                  {SECTION_ICONS.gallery[i % SECTION_ICONS.gallery.length]}
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // ─── FOOTER ──────────────────────────────────────────────────────────────
    if (section.type === 'footer') {
      return (
        <div key={section.id} style={{ ...wrapStyle, background: dark ? '#050a14' : '#0f172a' }}>
          {regenOverlay}
          <div style={{ padding: '56px 48px 32px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr', gap: 40, marginBottom: 40, maxWidth: 960, margin: '0 auto 40px' }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 18, color: '#fff', marginBottom: 12 }}>{siteName}</div>
                <p style={{ fontSize: 14, color: '#94a3b8', lineHeight: 1.8 }}>{content.substring(0, 100)}</p>
              </div>
              {[['Pages', navLinks.slice(0, 3).map(s => s.title)], ['Company', ['About', 'Blog', 'Careers']]].map(([heading, links]) => (
                <div key={String(heading)}>
                  <div style={{ fontWeight: 700, color: '#fff', fontSize: 14, marginBottom: 14 }}>{String(heading)}</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {(links as string[]).map(l => (
                      <a key={l} href="#" style={{ color: '#94a3b8', fontSize: 14, textDecoration: 'none' }}>{l}</a>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.07)', paddingTop: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: 960, margin: '0 auto', flexWrap: 'wrap', gap: 12 }}>
              <p style={{ fontSize: 13, color: '#475569' }}>© {new Date().getFullYear()} {siteName}. All rights reserved.</p>
              <p style={{ fontSize: 13, color: '#475569' }}>Made with ✨ AI Website Generator</p>
            </div>
          </div>
        </div>
      );
    }

    // ─── ABOUT / DEFAULT ─────────────────────────────────────────────────────
    const altBg = idx % 2 === 0 ? bg : subtle;
    const isLeft = idx % 2 === 0;
    return (
      <div key={section.id} style={{ ...wrapStyle, background: altBg }}>
        {regenOverlay}
        <div style={{ padding: '72px 48px' }}>
          <div style={{ maxWidth: 1000, margin: '0 auto', display: 'grid', gridTemplateColumns: isMinimal ? '1fr' : '1fr 1fr', gap: 52, alignItems: 'center' }}>
            {/* Text side */}
            <div style={{ order: isLeft ? 0 : 1 }}>
              <div style={{ display: 'inline-block', background: `${primary}18`, color: primary, padding: '4px 14px', borderRadius: 999, fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 16 }}>
                {section.type.charAt(0).toUpperCase() + section.type.slice(1)}
              </div>
              <h2 style={{ fontSize: 'clamp(1.5rem,2.5vw,2.2rem)', fontWeight: 800, color: fg, marginBottom: 20, lineHeight: 1.2, letterSpacing: '-0.02em' }}>{section.title}</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {paras.slice(0, 3).map((p, i) => (
                  <p key={i} style={{ fontSize: 16, color: muted, lineHeight: 1.8 }}>{p.substring(0, 220)}</p>
                ))}
              </div>
              {isList(content) && (
                <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {lines.slice(0, 5).map((item, i) => (
                    <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                      <span style={{ width: 20, height: 20, borderRadius: '50%', background: `${primary}20`, color: primary, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, flexShrink: 0, marginTop: 2 }}>✓</span>
                      <span style={{ fontSize: 15, color: fg, lineHeight: 1.5 }}>{item.substring(0, 80)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {/* Visual side */}
            {!isMinimal && (
              <div style={{ order: isLeft ? 1 : 0 }}>
                <div style={{
                  background: `linear-gradient(135deg,${primary}20,${primary}08)`,
                  borderRadius: isBold ? 0 : '20px',
                  padding: 36,
                  border: `1px solid ${primary}20`,
                  minHeight: 200,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                  position: 'relative',
                  overflow: 'hidden',
                }}>
                  <div style={{ position: 'absolute', top: -30, right: -30, width: 120, height: 120, borderRadius: '50%', background: `${primary}18` }} />
                  <div style={{ fontSize: 40, marginBottom: 4 }}>{section.type === 'about' ? '🏢' : section.type === 'services' ? '⚙️' : '📋'}</div>
                  {lines.slice(0, 4).map((item, i) => (
                    <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center', background: getCardBg(dark), padding: '10px 14px', borderRadius: cardRadius, border: `1px solid ${border}` }}>
                      <span style={{ color: primary, fontWeight: 700 }}>{i + 1}.</span>
                      <span style={{ fontSize: 14, color: fg }}>{item.substring(0, 60)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const navStyle: React.CSSProperties = {
    background: dark ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.92)',
    borderBottom: `1px solid ${border}`,
    backdropFilter: 'blur(12px)',
    padding: '0 48px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 64,
    position: 'sticky',
    top: 0,
    zIndex: 100,
  };

  return (
    <div style={containerStyle}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Playfair+Display:wght@400;600;700;800&family=Roboto:wght@400;500;700&family=Montserrat:wght@400;500;600;700&display=swap');
      `}</style>

      {/* Sticky Navbar */}
      <div style={navStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 32, height: 32, borderRadius: isBold ? 0 : 8, background: primary, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>✦</div>
          <span style={{ fontWeight: 800, fontSize: 16, color: fg }}>{siteName}</span>
        </div>
        <div style={{ display: 'flex', gap: 28, alignItems: 'center' }}>
          {navLinks.slice(0, 4).map(s => (
            <a key={s.id} href="#" style={{ color: muted, textDecoration: 'none', fontSize: 14, fontWeight: 500 }}>{s.title}</a>
          ))}
          {navLinks.length > 0 && (
            <button style={{ background: primary, color: '#fff', padding: '8px 20px', borderRadius: isBold ? 0 : 999, fontSize: 13, fontWeight: 700, border: 'none', cursor: 'pointer' }}>
              Get Started
            </button>
          )}
        </div>
      </div>

      {/* Sections */}
      {visibleSections.length === 0 ? (
        <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 40 }}>📄</div>
          <p style={{ color: muted, fontSize: 16 }}>No visible sections yet</p>
        </div>
      ) : (
        visibleSections.map((section, idx) => renderSection(section, idx))
      )}
    </div>
  );
}

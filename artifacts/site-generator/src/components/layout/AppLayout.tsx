import React from 'react';
import { Link, useLocation } from 'wouter';
import { Sparkles, LayoutDashboard, Settings, Plus, Home } from 'lucide-react';
import { motion } from 'framer-motion';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { name: 'Generate', href: '/', icon: Plus },
    { name: 'My Sites', href: '/sites', icon: LayoutDashboard },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Sidebar Navigation */}
      <nav className="w-full md:w-64 border-b md:border-b-0 md:border-r border-border/50 bg-card/50 backdrop-blur-xl flex flex-col p-4 shrink-0">
        <div className="flex items-center gap-2 mb-8 px-2 pt-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
            <Sparkles className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-display font-bold text-xl tracking-tight">SiteGen AI</span>
        </div>

        <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-visible">
          {navItems.map((item) => {
            const isActive = location === item.href || (location.startsWith('/sites/') && item.href === '/sites' && location !== '/');
            return (
              <Link key={item.name} href={item.href} className="group relative">
                <div className={`
                  flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200
                  ${isActive 
                    ? 'text-primary font-semibold' 
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  }
                `}>
                  {isActive && (
                    <motion.div
                      layoutId="activeNav"
                      className="absolute inset-0 bg-primary/10 rounded-xl"
                      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    />
                  )}
                  <item.icon className={`w-5 h-5 relative z-10 ${isActive ? 'text-primary' : ''}`} />
                  <span className="relative z-10">{item.name}</span>
                </div>
              </Link>
            );
          })}
        </div>
        
        <div className="mt-auto hidden md:block">
          <div className="p-4 rounded-xl bg-gradient-to-br from-primary/5 to-accent/5 border border-primary/10">
            <h4 className="font-semibold text-sm mb-1 text-foreground">Pro Plan</h4>
            <p className="text-xs text-muted-foreground mb-3">You have 12 generations remaining this month.</p>
            <button className="w-full py-2 bg-background border border-border rounded-lg text-sm font-medium hover:bg-muted transition-colors">
              Upgrade
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden relative">
        {children}
      </main>
    </div>
  );
}

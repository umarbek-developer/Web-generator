import React from "react";
import { Link } from "wouter";
import { Sparkles } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background text-foreground">
      <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 text-primary">
        <Sparkles className="w-8 h-8" />
      </div>
      <h1 className="text-4xl font-display font-bold mb-4">404 - Page Not Found</h1>
      <p className="text-muted-foreground mb-8 text-lg">The page you are looking for doesn't exist.</p>
      <Link href="/" className="px-6 py-3 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/90 transition-colors">
        Back to Home
      </Link>
    </div>
  );
}

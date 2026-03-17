import React, { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { Save, ArrowLeft, Monitor, Smartphone, Check, Loader2, Download } from 'lucide-react';
import { useGetSite, useUpdateSite, Site, SiteSection, SiteControls } from '@workspace/api-client-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { ChatPanel } from '@/components/editor/ChatPanel';
import { SortableSectionList } from '@/components/editor/SortableSectionList';
import { SitePreview } from '@/components/editor/SitePreview';
import { useToast } from '@/hooks/use-toast';

export default function Editor() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const siteId = params.id ? parseInt(params.id) : null;
  const { toast } = useToast();

  const { data: site, isLoading, isError } = useGetSite(siteId as number, { query: { enabled: !!siteId } });
  const updateSiteMutation = useUpdateSite();

  const [localSite, setLocalSite] = useState<Site | null>(null);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [isSaving, setIsSaving] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [regeneratingSection, setRegeneratingSection] = useState<string | null>(null);

  useEffect(() => {
    if (site && !localSite) {
      setLocalSite(site);
    }
  }, [site, localSite]);

  if (isLoading || !localSite) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-full">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  if (isError) {
    return (
      <AppLayout>
        <div className="p-8 text-center">
          <h2 className="text-xl font-bold text-destructive">Error loading site</h2>
          <p className="text-muted-foreground mt-2">The site could not be found or you don't have permission.</p>
        </div>
      </AppLayout>
    );
  }

  const handleUpdateControls = (key: keyof SiteControls, value: any) => {
    setLocalSite(prev => prev ? {
      ...prev,
      controls: { ...prev.controls, [key]: value }
    } : null);
  };

  const handleUpdateSections = (sections: SiteSection[]) => {
    setLocalSite(prev => prev ? { ...prev, sections } : null);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateSiteMutation.mutateAsync({
        id: localSite.id,
        data: {
          name: localSite.name,
          sections: localSite.sections,
          controls: localSite.controls
        }
      });
      toast({ title: "Site saved successfully", description: "All changes have been applied." });
    } catch (e) {
      toast({ title: "Failed to save", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownload = async () => {
    if (!localSite) return;
    setIsDownloading(true);
    try {
      // Save first so export reflects latest state
      await updateSiteMutation.mutateAsync({
        id: localSite.id,
        data: { name: localSite.name, sections: localSite.sections, controls: localSite.controls }
      });
      const res = await fetch(`/api/sites/${localSite.id}/export`);
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${localSite.name.replace(/[^a-z0-9]/gi, "-").toLowerCase()}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: "Download ready!", description: "Your website ZIP has been downloaded." });
    } catch (e) {
      toast({ title: "Download failed", variant: "destructive" });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleRegenerateSection = async (sectionId: string) => {
    setRegeneratingSection(sectionId);
    try {
      const response = await fetch(`/api/sites/${localSite.id}/regenerate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sectionId, instruction: "Make it better and more modern." })
      });
      
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullContent = "";

      if (reader) {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const dataStr = line.slice(6).trim();
              if (dataStr === '[DONE]') continue;
              try {
                const data = JSON.parse(dataStr);
                if (data.content) {
                  fullContent += data.content;
                }
              } catch (e) {}
            }
          }
        }
        
        // Update local section with regenerated content
        setLocalSite(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            sections: prev.sections.map(s => s.id === sectionId ? { ...s, content: fullContent || s.content } : s)
          };
        });
        toast({ title: "Section regenerated!" });
      }
    } catch (e) {
      toast({ title: "Regeneration failed", variant: "destructive" });
    } finally {
      setRegeneratingSection(null);
    }
  };

  return (
    <AppLayout>
      <div className="flex h-full overflow-hidden">
        
        {/* LEFT SIDEBAR - CONTROLS */}
        <div className="w-80 bg-card border-r border-border flex flex-col h-full shrink-0 z-10 shadow-xl shadow-black/5">
          <div className="p-4 border-b border-border flex items-center gap-3 bg-muted/20">
            <button onClick={() => setLocation('/sites')} className="p-2 hover:bg-muted rounded-lg text-muted-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <input 
              type="text" 
              value={localSite.name}
              onChange={e => setLocalSite(prev => prev ? {...prev, name: e.target.value} : null)}
              className="bg-transparent font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 rounded-md px-2 py-1 w-full"
            />
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-8">
            
            {/* Theme Controls */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Theme & Style</h3>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Primary Color</label>
                <div className="flex gap-2 flex-wrap">
                  {['#4f46e5', '#2563eb', '#0ea5e9', '#0891b2', '#0d9488', '#059669', '#16a34a', '#d97706', '#ea580c', '#e11d48', '#be123c', '#db2777'].map(color => (
                    <button
                      key={color}
                      onClick={() => handleUpdateControls('primaryColor', color)}
                      className={`w-8 h-8 rounded-full shadow-sm hover:scale-110 transition-transform ${localSite.controls.primaryColor === color ? 'ring-2 ring-offset-2 ring-primary' : ''}`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Typography</label>
                <select 
                  value={localSite.controls.fontFamily}
                  onChange={e => handleUpdateControls('fontFamily', e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="Inter">Inter (Clean, Tech)</option>
                  <option value="Playfair Display">Playfair (Elegant, Serif)</option>
                  <option value="Roboto">Roboto (Standard)</option>
                  <option value="Montserrat">Montserrat (Geometric)</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Layout Style</label>
                <div className="grid grid-cols-2 gap-2">
                  {['modern', 'classic', 'minimal', 'bold'].map((layout) => (
                    <button
                      key={layout}
                      onClick={() => handleUpdateControls('layout', layout)}
                      className={`
                        px-3 py-2 rounded-xl text-sm font-medium capitalize border transition-all
                        ${localSite.controls.layout === layout 
                          ? 'bg-primary/10 border-primary text-primary shadow-sm' 
                          : 'bg-background border-border text-muted-foreground hover:border-muted-foreground'
                        }
                      `}
                    >
                      {layout}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="text-sm font-medium">Dark Mode</label>
                <button 
                  onClick={() => handleUpdateControls('darkMode', !localSite.controls.darkMode)}
                  className={`relative w-12 h-6 rounded-full transition-colors ${localSite.controls.darkMode ? 'bg-primary' : 'bg-muted-foreground/30'}`}
                >
                  <div className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${localSite.controls.darkMode ? 'translate-x-6' : 'translate-x-0'}`} />
                </button>
              </div>
            </div>

            <hr className="border-border" />

            {/* Sections */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Sections</h3>
              </div>
              
              <SortableSectionList 
                sections={localSite.sections} 
                onChange={handleUpdateSections}
                onRegenerate={handleRegenerateSection}
              />
            </div>
            
          </div>
          
          {/* Actions */}
          <div className="p-4 border-t border-border bg-card space-y-2">
            <button 
              onClick={handleSave}
              disabled={isSaving}
              className="w-full py-2.5 bg-gradient-to-r from-primary to-primary/90 text-primary-foreground font-semibold rounded-xl shadow-lg shadow-primary/25 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-50 flex justify-center items-center gap-2 text-sm"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Changes
            </button>
            <button 
              onClick={handleDownload}
              disabled={isDownloading}
              className="w-full py-2.5 bg-muted hover:bg-muted/80 text-foreground font-semibold rounded-xl border border-border hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-50 flex justify-center items-center gap-2 text-sm"
            >
              {isDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Download ZIP
            </button>
          </div>
        </div>

        {/* RIGHT PREVIEW AREA */}
        <div className="flex-1 bg-muted/30 relative flex flex-col h-full">
          
          {/* Preview Toolbar */}
          <div className="h-14 border-b border-border bg-background/50 backdrop-blur-md flex items-center justify-center gap-2 absolute top-0 w-full z-10">
            <div className="bg-muted p-1 rounded-lg flex gap-1 border border-border shadow-sm">
              <button 
                onClick={() => setPreviewMode('desktop')}
                className={`p-1.5 rounded-md transition-colors ${previewMode === 'desktop' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
              >
                <Monitor className="w-4 h-4" />
              </button>
              <button 
                onClick={() => setPreviewMode('mobile')}
                className={`p-1.5 rounded-md transition-colors ${previewMode === 'mobile' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
              >
                <Smartphone className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Canvas */}
          <div className="flex-1 pt-14 pb-8 px-4 overflow-hidden flex items-center justify-center bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-fixed">
            <div 
              className={`
                h-full bg-background rounded-2xl shadow-2xl overflow-hidden border border-border transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]
                ${previewMode === 'mobile' ? 'w-[375px]' : 'w-full max-w-[1200px]'}
              `}
            >
              <SitePreview 
                sections={localSite.sections} 
                controls={localSite.controls} 
                isRegeneratingSectionId={regeneratingSection}
              />
            </div>
          </div>

        </div>

      </div>
      
      {/* Floating Chat */}
      <ChatPanel siteId={localSite.id} />
    </AppLayout>
  );
}

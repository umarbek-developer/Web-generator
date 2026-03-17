import React from 'react';
import { useLocation } from 'wouter';
import { format } from 'date-fns';
import { Plus, Trash2, Edit2, Globe } from 'lucide-react';
import { useListSites, useDeleteSite } from '@workspace/api-client-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { motion } from 'framer-motion';

export default function SitesList() {
  const [, setLocation] = useLocation();
  const { data: sites, isLoading, refetch } = useListSites();
  const deleteSite = useDeleteSite();

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this site?")) {
      await deleteSite.mutateAsync({ id });
      refetch();
    }
  };

  return (
    <AppLayout>
      <div className="p-8 max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-10">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">My Sites</h1>
            <p className="text-muted-foreground mt-1">Manage and edit your generated websites</p>
          </div>
          <button 
            onClick={() => setLocation('/')}
            className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground font-semibold rounded-xl shadow-lg shadow-primary/25 hover:shadow-xl hover:-translate-y-0.5 transition-all"
          >
            <Plus className="w-5 h-5" />
            New Site
          </button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-64 bg-card rounded-2xl border border-border animate-pulse shadow-sm" />
            ))}
          </div>
        ) : !sites || sites.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <img 
              src={`${import.meta.env.BASE_URL}images/empty-sites.png`} 
              alt="Empty Sites" 
              className="w-64 h-64 object-contain mb-8 opacity-80"
            />
            <h3 className="text-2xl font-bold text-foreground mb-2">No sites yet</h3>
            <p className="text-muted-foreground mb-8 max-w-md">You haven't generated any websites yet. Upload a file to let AI build your first masterpiece.</p>
            <button 
              onClick={() => setLocation('/')}
              className="px-8 py-3 bg-foreground text-background font-semibold rounded-xl hover:-translate-y-0.5 transition-transform"
            >
              Generate First Site
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sites.map((site, idx) => (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                key={site.id}
                onClick={() => setLocation(`/sites/${site.id}`)}
                className="group cursor-pointer bg-card rounded-2xl border border-border shadow-md hover:shadow-xl hover:border-primary/30 transition-all duration-300 overflow-hidden flex flex-col"
              >
                {/* Mock Thumbnail Area */}
                <div 
                  className="h-40 w-full relative border-b border-border flex items-center justify-center"
                  style={{ backgroundColor: site.controls.primaryColor + '15' }} // 10% opacity primary color
                >
                  <Globe className="w-12 h-12 opacity-20" style={{ color: site.controls.primaryColor }} />
                  <div className="absolute top-4 left-4 flex gap-2">
                    <span className="px-2.5 py-1 bg-background/80 backdrop-blur-sm rounded-md text-xs font-medium border border-border shadow-sm capitalize">
                      {site.controls.layout}
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="text-lg font-bold text-foreground mb-1 line-clamp-1 group-hover:text-primary transition-colors">{site.name}</h3>
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{site.description}</p>
                  
                  <div className="mt-auto pt-4 flex items-center justify-between border-t border-border">
                    <span className="text-xs text-muted-foreground font-medium">
                      {format(new Date(site.createdAt), 'MMM d, yyyy')}
                    </span>
                    <div className="flex gap-2">
                      <button 
                        onClick={(e) => { e.stopPropagation(); setLocation(`/sites/${site.id}`); }}
                        className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={(e) => handleDelete(site.id, e)}
                        className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}

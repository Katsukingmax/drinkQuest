import { useEffect, useState } from 'react';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { Bar } from '@/types/types';
import MainLayout from '@/components/layouts/MainLayout';
import { Button } from '@/components/ui/button';
import { MapPin, Navigation } from 'lucide-react';
import { cn } from '@/lib/utils';

function openInGoogleMaps(bar: Bar) {
  // Prefer coordinate-based deep link for accuracy; fall back to address search
  const query = bar.latitude && bar.longitude
    ? `${bar.latitude},${bar.longitude}`
    : encodeURIComponent(bar.name + ' ' + bar.address);
  window.open(`https://maps.google.com/?q=${query}`, '_blank', 'noopener,noreferrer');
}

export default function RecommendationsPage() {
  const [bars, setBars] = useState<Bar[]>([]);
  const [loading, setLoading] = useState(true);
  const { profile } = useAuth();

  useEffect(() => {
    loadBars();
  }, [profile]);

  const loadBars = async () => {
    setLoading(true);
    const { data: barsData } = await supabase
      .from('bars')
      .select('*')
      .limit(20);
    setBars(barsData || []);
    setLoading(false);

    // Update mission progress
    if (profile) {
      await supabase.rpc('update_mission_progress', { p_user_id: profile.id, p_mission_type: 'view_bars' });
    }
  };

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto px-4 py-8 md:py-12">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-2xl font-semibold tracking-tight text-balance">Bar Guide</h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            Find your next night out
          </p>
        </div>

        {/* Bar list */}
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : bars.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <MapPin className="h-8 w-8 text-muted-foreground/40 mb-4" />
            <p className="text-sm text-muted-foreground">No bars in the guide yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {bars.map((bar, idx) => (
              <BarCard key={bar.id} bar={bar} index={idx} />
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}

interface BarCardProps {
  bar: Bar;
  index: number;
}

function BarCard({ bar, index }: BarCardProps) {
  return (
    <div
      className={cn(
        'group flex items-start justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-4',
        'hover:border-primary/30 hover:bg-card/80 transition-all duration-200',
        'opacity-0 intersect:opacity-100 intersect:translate-y-0 translate-y-2 transition-all duration-500',
      )}
      style={{ transitionDelay: `${index * 40}ms` }}
    >
      {/* Left: info */}
      <div className="flex-1 min-w-0 space-y-1.5">
        <h3 className="font-medium text-base text-foreground leading-snug truncate">
          {bar.name}
        </h3>
        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 shrink-0 mt-px" />
          <span className="leading-relaxed">{bar.address}</span>
        </p>
        {/* Optional vibe description — uses 'description' field if present */}
        {(bar as Bar & { description?: string }).description && (
          <p className="text-xs text-muted-foreground/70 italic leading-relaxed line-clamp-2">
            {(bar as Bar & { description?: string }).description}
          </p>
        )}
      </div>

      {/* Right: Maps button */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => openInGoogleMaps(bar)}
        className="shrink-0 flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground border border-border/60 hover:border-primary/40 rounded-xl h-9 px-3"
      >
        <Navigation className="h-3.5 w-3.5" />
        <span className="hidden md:inline">Maps</span>
      </Button>
    </div>
  );
}

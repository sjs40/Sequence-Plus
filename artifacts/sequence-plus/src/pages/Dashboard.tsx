import { useState } from "react";
import { useGetPitchers, useGetDashboard, useRefreshDevData } from "@workspace/api-client-react";
import { Loader2, RefreshCw, AlertTriangle, AlertCircle, ChevronsUpDown, Check } from "lucide-react";
import { format } from "date-fns";

// Components
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useToast } from "@/hooks/use-toast";

// Utils
import { cn } from "@/lib/utils";

// Pitch Colors
const getPitchColor = (pitchType: string) => {
  const map: Record<string, string> = {
    FF: "hsl(210 100% 60%)",
    SL: "hsl(40 100% 55%)",
    CH: "hsl(140 70% 50%)",
    CU: "hsl(280 80% 65%)",
    SI: "hsl(190 90% 50%)",
    KC: "hsl(170 80% 45%)",
    FS: "hsl(10 90% 60%)",
    FC: "hsl(250 80% 60%)",
  };
  return map[pitchType] || "hsl(0 0% 50%)";
};

// Main Dashboard Component
export default function Dashboard() {
  const [selectedPitcher, setSelectedPitcher] = useState<string>("");
  const [pitcherOpen, setPitcherOpen] = useState(false);
  const [batterHand, setBatterHand] = useState<"ALL" | "L" | "R">("ALL");
  const [twoPitchLimit, setTwoPitchLimit] = useState<"25" | "50" | "ALL">("25");
  const { toast } = useToast();

  const { data: pitchers = [], isLoading: isLoadingPitchers } = useGetPitchers();

  const { data: dashboardData, isLoading: isLoadingDashboard } = useGetDashboard(
    { 
      pitcher_id: Number(selectedPitcher), 
      batter_hand: batterHand,
      season: 2026
    },
    { query: { enabled: !!selectedPitcher } }
  );

  const refreshMutation = useRefreshDevData({
    mutation: {
      onSuccess: (res) => {
        toast({ title: "Data Refreshed", description: res.message });
      },
      onError: (err) => {
        toast({ title: "Refresh Failed", description: err.error, variant: "destructive" });
      }
    }
  });

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row font-sans selection:bg-primary selection:text-primary-foreground dark">
      {/* Sidebar */}
      <aside className="w-64 bg-sidebar border-r border-sidebar-border hidden md:flex flex-col sticky top-0 h-screen">
        <div className="p-4 border-b border-sidebar-border">
          <div className="font-mono text-sm tracking-widest text-sidebar-foreground font-bold flex items-center gap-2">
            <div className="w-2 h-2 rounded-sm bg-primary"></div>
            SEQUENCE+
          </div>
        </div>
        <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
          <div className="px-2 py-1 text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider mb-2 mt-4">Analysis</div>
          {[
            { id: "dashboard", label: "Dashboard", active: true },
            { id: "pitch-mix", label: "Pitch Mix", active: false },
            { id: "counts", label: "Counts", active: false },
            { id: "prior-1", label: "Prior Pitch", active: false },
            { id: "prior-2", label: "Prior 2 Pitches", active: false },
          ].map(item => (
            <button
              key={item.id}
              className={cn(
                "w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors",
                item.active 
                  ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              )}
            >
              {item.label}
            </button>
          ))}
          
          <div className="px-2 py-1 text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider mb-2 mt-6 border-t border-sidebar-border pt-6">Advanced</div>
          {[
            { id: "location", label: "Location" },
            { id: "tunnels", label: "Pitch Tunnels" },
            { id: "tree", label: "Sequence Tree" },
          ].map(item => (
            <div
              key={item.id}
              className="w-full flex items-center justify-between px-3 py-2 text-sm font-medium text-sidebar-foreground/40 opacity-70 cursor-not-allowed"
            >
              {item.label}
              <Badge variant="outline" className="text-[10px] h-4 px-1 py-0 font-normal opacity-70 text-sidebar-foreground/50 border-sidebar-border">Coming Soon</Badge>
            </div>
          ))}
        </nav>
        <div className="p-4 border-t border-sidebar-border">
          <div className="text-xs text-sidebar-foreground/50 font-mono">v0.1.0-beta</div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Top Control Bar */}
        <header className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border p-4 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="w-64">
              <Popover open={pitcherOpen} onOpenChange={setPitcherOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={pitcherOpen}
                    className="w-full justify-between bg-card border-border h-9 font-medium shadow-none px-3"
                  >
                    <span className="truncate text-left">
                      {selectedPitcher
                        ? pitchers.find(p => p.pitcher_id.toString() === selectedPitcher)?.name
                        : isLoadingPitchers ? "Loading pitchers..." : "Select Pitcher..."}
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-64 p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Search pitcher..." className="h-9" />
                    <CommandList className="max-h-72 overflow-y-auto">
                      <CommandEmpty>No pitcher found.</CommandEmpty>
                      <CommandGroup>
                        {pitchers.map(p => (
                          <CommandItem
                            key={p.pitcher_id}
                            value={p.name}
                            onSelect={() => {
                              setSelectedPitcher(p.pitcher_id.toString());
                              setPitcherOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                selectedPitcher === p.pitcher_id.toString() ? "opacity-100" : "opacity-0"
                              )}
                            />
                            {p.name}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="flex bg-card border border-border rounded-md p-0.5 h-9">
              {(["ALL", "L", "R"] as const).map(hand => (
                <button
                  key={hand}
                  onClick={() => setBatterHand(hand)}
                  className={cn(
                    "px-3 py-1 text-xs font-medium rounded-sm transition-colors",
                    batterHand === hand 
                      ? "bg-primary text-primary-foreground shadow-sm" 
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {hand === "ALL" ? "All Bats" : `${hand}HB`}
                </button>
              ))}
            </div>

            <div className="h-9 px-3 flex items-center justify-center border border-border bg-card rounded-md text-xs font-medium text-muted-foreground cursor-not-allowed opacity-80">
              Season: 2026
            </div>
          </div>

          <Button 
            variant="outline" 
            size="sm" 
            className="h-9 font-medium"
            onClick={() => refreshMutation.mutate()}
            disabled={refreshMutation.isPending}
          >
            {refreshMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
            Refresh Data
          </Button>
        </header>

        {/* Dashboard Area */}
        <div className="flex-1 p-6 overflow-y-auto">
          {!selectedPitcher ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-12 border border-dashed border-border rounded-lg bg-card/30">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
                <AlertCircle className="w-6 h-6 text-muted-foreground" />
              </div>
              <h2 className="text-lg font-medium text-foreground mb-2">Select a pitcher to begin</h2>
              <p className="text-sm text-muted-foreground max-w-md">
                Choose a pitcher from the dropdown above to view their pitch sequencing analytics, count matrices, and baseline pitch mix.
              </p>
            </div>
          ) : isLoadingDashboard ? (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="space-y-2">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-4 w-96" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                {Array.from({length: 6}).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}
              </div>
              <Skeleton className="h-96 w-full" />
            </div>
          ) : dashboardData ? (
            <div className="space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
              
              {/* Header Info */}
              <div>
                <h1 className="text-2xl font-bold tracking-tight mb-1 flex items-center gap-3">
                  {dashboardData.pitcher.name}
                  {dashboardData.meta.is_mock && (
                    <Badge variant="destructive" className="font-mono text-[10px] py-0 tracking-wider">
                      DEMO DATA
                    </Badge>
                  )}
                </h1>
                <div className="flex items-center gap-4 text-sm text-muted-foreground font-mono">
                  <span>n = {dashboardData.meta.total_pitches.toLocaleString()} pitches</span>
                  <span>•</span>
                  <span>Updated: {dashboardData.meta.last_updated ? format(new Date(dashboardData.meta.last_updated), "MMM d, yyyy HH:mm") : "Unknown"}</span>
                </div>
              </div>

              {dashboardData.meta.is_mock && (
                <div className="bg-destructive/10 border border-destructive/20 text-destructive-foreground px-4 py-3 rounded-md flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 mt-0.5 text-destructive" />
                  <div>
                    <h4 className="font-medium text-destructive">Viewing Demo Data</h4>
                    <p className="text-sm text-destructive/80 mt-1">Load real pitcher data to begin comprehensive analysis.</p>
                  </div>
                </div>
              )}

              {/* 1. Baseline Pitch Mix */}
              <section className="space-y-3">
                <h3 className="text-sm font-bold tracking-wider text-muted-foreground uppercase">Baseline Pitch Mix</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-auto-fit gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
                  {dashboardData.baseline.map(pitch => (
                    <Card key={pitch.pitch_type} className="p-4 bg-card border-border hover:border-muted-foreground/30 transition-colors shadow-sm">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <div className="text-xl font-bold tracking-tight" style={{ color: getPitchColor(pitch.pitch_type) }}>{pitch.pitch_type}</div>
                          <div className="text-xs text-muted-foreground font-medium">{pitch.pitch_name}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-xl font-bold">{pitch.pct.toFixed(1)}%</div>
                          <div className="text-[10px] text-muted-foreground font-mono mt-0.5">n={pitch.n}</div>
                        </div>
                      </div>
                      <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden mt-4">
                        <div 
                          className="h-full rounded-full transition-all duration-1000 ease-out" 
                          style={{ width: `${pitch.pct}%`, backgroundColor: getPitchColor(pitch.pitch_type) }} 
                        />
                      </div>
                    </Card>
                  ))}
                </div>
              </section>

              {/* 2. Count Matrix */}
              <section className="space-y-3">
                <h3 className="text-sm font-bold tracking-wider text-muted-foreground uppercase">Count Matrix</h3>
                <div className="bg-card border border-border rounded-lg overflow-x-auto shadow-sm">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-semibold border-b border-r border-border min-w-[120px]">Count</th>
                        {dashboardData.baseline.map(p => (
                          <th key={p.pitch_type} className="px-4 py-3 font-bold border-b border-border text-center min-w-[100px]" style={{ color: getPitchColor(p.pitch_type) }}>
                            {p.pitch_type}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {dashboardData.count_matrix.map((row, i) => (
                        <tr key={row.context} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3 font-mono text-xs border-r border-border bg-muted/10">
                            <div className="font-semibold text-foreground">{row.context}</div>
                            <div className="text-[10px] text-muted-foreground mt-0.5">n={row.n}</div>
                          </td>
                          {dashboardData.baseline.map(baselinePitch => {
                            const cell = row.pitches.find(p => p.pitch_type === baselinePitch.pitch_type);
                            if (!cell || cell.n === 0) {
                              return <td key={baselinePitch.pitch_type} className="px-4 py-3 text-center text-muted-foreground/30 font-mono text-xs">-</td>;
                            }
                            
                            const isLowSample = cell.n < 10;
                            const isWarning = cell.n < 5;
                            const hasDelta = cell.delta_vs_baseline !== null && cell.delta_vs_baseline !== undefined;
                            const delta = cell.delta_vs_baseline || 0;
                            const isPos = delta > 0;
                            
                            return (
                              <td key={baselinePitch.pitch_type} className={cn("px-4 py-2 text-center", isLowSample && "opacity-60")}>
                                <div className="font-bold text-[15px]">{cell.pct.toFixed(1)}%</div>
                                {hasDelta && Math.abs(delta) > 0.5 && (
                                  <div className={cn(
                                    "text-[11px] font-mono mt-0.5 font-medium",
                                    isPos ? "text-[hsl(150_60%_45%)]" : "text-[hsl(220_10%_55%)]"
                                  )}>
                                    {isPos ? "+" : ""}{delta.toFixed(1)}%
                                  </div>
                                )}
                                <div className="text-[9px] text-muted-foreground font-mono mt-1 flex items-center justify-center gap-1">
                                  {isWarning && <span className="text-orange-500/80" title="Low sample size">⚠</span>}
                                  n={cell.n}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* 3. Previous Pitch Matrix */}
              <section className="space-y-3">
                <h3 className="text-sm font-bold tracking-wider text-muted-foreground uppercase">Previous Pitch</h3>
                <div className="bg-card border border-border rounded-lg overflow-x-auto shadow-sm">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-semibold border-b border-r border-border min-w-[200px]">Context</th>
                        {dashboardData.baseline.map(p => (
                          <th key={p.pitch_type} className="px-4 py-3 font-bold border-b border-border text-center min-w-[100px]" style={{ color: getPitchColor(p.pitch_type) }}>
                            {p.pitch_type}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {dashboardData.previous_pitch_matrix.map((row) => {
                        const isFirstPitch = row.context.toLowerCase().includes("first pitch");
                        return (
                          <tr key={row.context} className={cn("hover:bg-muted/30 transition-colors", isFirstPitch && "bg-primary/5")}>
                            <td className="px-4 py-3 border-r border-border bg-muted/5">
                              <div className={cn("text-xs font-semibold", isFirstPitch ? "text-primary font-bold" : "text-foreground")}>{row.context}</div>
                              <div className="text-[10px] text-muted-foreground mt-0.5 font-mono">n={row.n}</div>
                            </td>
                            {dashboardData.baseline.map(baselinePitch => {
                              const cell = row.pitches.find(p => p.pitch_type === baselinePitch.pitch_type);
                              if (!cell || cell.n === 0) return <td key={baselinePitch.pitch_type} className="px-4 py-3 text-center text-muted-foreground/30 font-mono text-xs">-</td>;
                              
                              const isLowSample = cell.n < 10;
                              const delta = cell.delta_vs_baseline || 0;
                              const isPos = delta > 0;
                              
                              return (
                                <td key={baselinePitch.pitch_type} className={cn("px-4 py-2 text-center", isLowSample && "opacity-60")}>
                                  <div className="font-bold text-[15px]">{cell.pct.toFixed(1)}%</div>
                                  {cell.delta_vs_baseline !== null && Math.abs(delta) > 0.5 && (
                                    <div className={cn(
                                      "text-[11px] font-mono mt-0.5 font-medium",
                                      isPos ? "text-[hsl(150_60%_45%)]" : "text-[hsl(220_10%_55%)]"
                                    )}>
                                      {isPos ? "+" : ""}{delta.toFixed(1)}%
                                    </div>
                                  )}
                                  <div className="text-[9px] text-muted-foreground font-mono mt-1">n={cell.n}</div>
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* 4. Previous Two Pitch Matrix */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold tracking-wider text-muted-foreground uppercase">Previous 2 Pitches</h3>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground font-medium">Show:</span>
                    <Select value={twoPitchLimit} onValueChange={(val: any) => setTwoPitchLimit(val)}>
                      <SelectTrigger className="w-[100px] h-7 text-xs bg-card border-border shadow-none">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="25">Top 25</SelectItem>
                        <SelectItem value="50">Top 50</SelectItem>
                        <SelectItem value="ALL">All Contexts</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="bg-card border border-border rounded-lg overflow-x-auto shadow-sm">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-semibold border-b border-r border-border min-w-[300px]">Context</th>
                        {dashboardData.baseline.map(p => (
                          <th key={p.pitch_type} className="px-4 py-3 font-bold border-b border-border text-center min-w-[100px]" style={{ color: getPitchColor(p.pitch_type) }}>
                            {p.pitch_type}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {dashboardData.previous_two_pitch_matrix
                        .slice(0, twoPitchLimit === "ALL" ? undefined : parseInt(twoPitchLimit))
                        .map((row) => {
                        return (
                          <tr key={row.context} className="hover:bg-muted/30 transition-colors">
                            <td className="px-4 py-3 border-r border-border bg-muted/5">
                              <div className="text-xs font-semibold text-foreground">{row.context}</div>
                              <div className="text-[10px] text-muted-foreground mt-0.5 font-mono">n={row.n}</div>
                            </td>
                            {dashboardData.baseline.map(baselinePitch => {
                              const cell = row.pitches.find(p => p.pitch_type === baselinePitch.pitch_type);
                              if (!cell || cell.n === 0) return <td key={baselinePitch.pitch_type} className="px-4 py-3 text-center text-muted-foreground/30 font-mono text-xs">-</td>;
                              
                              const isLowSample = cell.n < 10;
                              const isWarning = cell.n < 5;
                              const delta = cell.delta_vs_baseline || 0;
                              const isPos = delta > 0;
                              
                              return (
                                <td key={baselinePitch.pitch_type} className={cn("px-4 py-2 text-center", isLowSample && "opacity-60")}>
                                  <div className="font-bold text-[15px]">{cell.pct.toFixed(1)}%</div>
                                  {cell.delta_vs_baseline !== null && Math.abs(delta) > 0.5 && (
                                    <div className={cn(
                                      "text-[11px] font-mono mt-0.5 font-medium",
                                      isPos ? "text-[hsl(150_60%_45%)]" : "text-[hsl(220_10%_55%)]"
                                    )}>
                                      {isPos ? "+" : ""}{delta.toFixed(1)}%
                                    </div>
                                  )}
                                  <div className="text-[9px] text-muted-foreground font-mono mt-1 flex items-center justify-center gap-1">
                                    {isWarning && <span className="text-orange-500/80" title="Low sample size">⚠</span>}
                                    n={cell.n}
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}

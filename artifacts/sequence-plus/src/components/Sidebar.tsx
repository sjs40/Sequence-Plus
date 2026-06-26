import { useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Radio } from "lucide-react";

export default function Sidebar() {
  const [location, navigate] = useLocation();

  const isDashboard = location === "/" || location === "";
  const isLive = location.startsWith("/live");

  return (
    <aside className="w-64 bg-sidebar border-r border-sidebar-border hidden md:flex flex-col sticky top-0 h-screen">
      <div className="p-4 border-b border-sidebar-border">
        <div className="font-mono text-sm tracking-widest text-sidebar-foreground font-bold flex items-center gap-2">
          <div className="w-2 h-2 rounded-sm bg-primary"></div>
          SEQUENCE+
        </div>
      </div>
      <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
        <div className="px-2 py-1 text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider mb-2 mt-4">
          Live
        </div>
        <button
          onClick={() => navigate("/live")}
          className={cn(
            "w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2",
            isLive
              ? "bg-sidebar-accent text-sidebar-accent-foreground"
              : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
          )}
        >
          <Radio className="w-3.5 h-3.5 text-red-500" />
          Live Games
        </button>

        <div className="px-2 py-1 text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider mb-2 mt-4">
          Analysis
        </div>
        {[
          { id: "dashboard", label: "Dashboard", path: "/" },
          { id: "pitch-mix", label: "Pitch Mix", path: null },
          { id: "counts", label: "Counts", path: null },
          { id: "prior-1", label: "Prior Pitch", path: null },
          { id: "prior-2", label: "Prior 2 Pitches", path: null },
        ].map((item) =>
          item.path ? (
            <button
              key={item.id}
              onClick={() => navigate(item.path!)}
              className={cn(
                "w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors",
                item.path === "/" && isDashboard
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              )}
            >
              {item.label}
            </button>
          ) : (
            <div
              key={item.id}
              className="w-full flex items-center justify-between px-3 py-2 text-sm font-medium text-sidebar-foreground/40 opacity-70 cursor-not-allowed"
            >
              {item.label}
            </div>
          )
        )}

        <div className="px-2 py-1 text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider mb-2 mt-6 border-t border-sidebar-border pt-6">
          Advanced
        </div>
        {[
          { id: "location", label: "Location" },
          { id: "tunnels", label: "Pitch Tunnels" },
          { id: "tree", label: "Sequence Tree" },
        ].map((item) => (
          <div
            key={item.id}
            className="w-full flex items-center justify-between px-3 py-2 text-sm font-medium text-sidebar-foreground/40 opacity-70 cursor-not-allowed"
          >
            {item.label}
            <Badge
              variant="outline"
              className="text-[10px] h-4 px-1 py-0 font-normal opacity-70 text-sidebar-foreground/50 border-sidebar-border"
            >
              Coming Soon
            </Badge>
          </div>
        ))}
      </nav>
      <div className="p-4 border-t border-sidebar-border">
        <div className="text-xs text-sidebar-foreground/50 font-mono">v0.1.0-beta</div>
      </div>
    </aside>
  );
}

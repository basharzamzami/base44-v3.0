import React from "react";

interface LeftRailProps {
  active?: string;
  onNavigate?: (id: string) => void;
  collapsed?: boolean;
}

const navigationItems = [
  { id: "explorer", label: "Explorer", icon: "🔍" },
  { id: "cop", label: "COP", icon: "🗺️" },
  { id: "workflows", label: "Workflows", icon: "⚡" },
  { id: "models", label: "Models", icon: "🧠" },
  { id: "marketplace", label: "Marketplace", icon: "📦" },
  { id: "admin", label: "Admin", icon: "⚙️" }
];

export const LeftRail: React.FC<LeftRailProps> = ({
  active = "cop",
  onNavigate,
  collapsed = false
}) => {
  return (
    <nav className="left-rail" aria-label="Main navigation">
      {navigationItems.map((item) => (
        <button
          key={item.id}
          onClick={() => onNavigate?.(item.id)}
          style={{
            background: item.id === active 
              ? "linear-gradient(90deg, rgba(11,116,255,0.14), transparent)" 
              : "transparent",
            color: item.id === active ? "var(--text-1)" : "var(--muted)",
            border: "none",
            padding: collapsed ? "12px 8px" : "10px 12px",
            borderRadius: "var(--radius-sm)",
            textAlign: "left",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: collapsed ? 0 : "8px",
            fontSize: collapsed ? "16px" : "var(--body-size)",
            fontWeight: item.id === active ? "600" : "400",
            transition: "all 0.2s ease",
            width: "100%",
            justifyContent: collapsed ? "center" : "flex-start"
          }}
          onMouseEnter={(e) => {
            if (item.id !== active) {
              e.currentTarget.style.background = "rgba(255,255,255,0.04)";
              e.currentTarget.style.color = "var(--text-2)";
            }
          }}
          onMouseLeave={(e) => {
            if (item.id !== active) {
              e.currentTarget.style.background = "transparent";
              e.currentTarget.style.color = "var(--muted)";
            }
          }}
          title={collapsed ? item.label : undefined}
        >
          <span style={{ fontSize: collapsed ? "18px" : "14px" }}>
            {item.icon}
          </span>
          {!collapsed && (
            <span style={{ fontSize: "var(--body-size)" }}>
              {item.label}
            </span>
          )}
        </button>
      ))}
      
      {/* Collapse Toggle */}
      <div style={{ marginTop: "auto", paddingTop: "var(--space-sm)" }}>
        <button
          onClick={() => {/* Toggle collapsed state */}}
          style={{
            background: "transparent",
            border: "none",
            color: "var(--muted)",
            cursor: "pointer",
            padding: "8px",
            borderRadius: "var(--radius-sm)",
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "14px",
            transition: "all 0.2s ease"
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "var(--glass)";
            e.currentTarget.style.color = "var(--text-2)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.color = "var(--muted)";
          }}
          title="Toggle navigation"
        >
          {collapsed ? "→" : "←"}
        </button>
      </div>
    </nav>
  );
};

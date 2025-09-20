import React from "react";

interface MetricCardProps {
  label: string;
  value: string | number;
  delta?: string;
  color?: string;
  unit?: string;
  trend?: "up" | "down" | "stable";
  threshold?: {
    warning: number;
    danger: number;
  };
  infoTooltip?: string;
  onClick?: () => void;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  delta,
  color,
  unit = "",
  trend,
  threshold,
  infoTooltip,
  onClick
}) => {
  const getDeltaColor = () => {
    if (!delta) return "var(--muted)";
    if (delta.startsWith("+")) return "var(--accent)";
    if (delta.startsWith("-")) return "var(--danger)";
    return "var(--muted)";
  };

  const getValueColor = () => {
    if (color) return color;
    if (threshold && typeof value === "number") {
      if (value >= threshold.danger) return "var(--danger)";
      if (value >= threshold.warning) return "var(--warning)";
    }
    return "var(--text-1)";
  };

  const getTrendIcon = () => {
    switch (trend) {
      case "up": return "↗";
      case "down": return "↘";
      case "stable": return "→";
      default: return null;
    }
  };

  return (
    <div 
      className="card kpi" 
      role="region" 
      aria-label={label}
      onClick={onClick}
      style={{
        cursor: onClick ? "pointer" : "default",
        position: "relative",
        minHeight: "80px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between"
      }}
      onMouseEnter={(e) => {
        if (onClick) {
          e.currentTarget.style.transform = "translateY(-2px)";
          e.currentTarget.style.boxShadow = "var(--shadow-lg)";
        }
      }}
      onMouseLeave={(e) => {
        if (onClick) {
          e.currentTarget.style.transform = "translateY(0)";
          e.currentTarget.style.boxShadow = "var(--shadow-sm)";
        }
      }}
    >
      {/* Header with label and delta */}
      <div style={{ 
        display: "flex", 
        justifyContent: "space-between", 
        alignItems: "baseline",
        marginBottom: "var(--space-xs)"
      }}>
        <div 
          className="label" 
          style={{ 
            color: "var(--muted)", 
            fontSize: "12px",
            fontWeight: "600",
            textTransform: "uppercase",
            letterSpacing: "0.5px"
          }}
        >
          {label}
        </div>
        {delta && (
          <div style={{
            fontSize: "12px",
            color: getDeltaColor(),
            fontWeight: "600",
            display: "flex",
            alignItems: "center",
            gap: "4px"
          }}>
            {getTrendIcon()}
            {delta}
          </div>
        )}
      </div>

      {/* Main value */}
      <div 
        className="value" 
        style={{ 
          color: getValueColor(),
          fontSize: "24px",
          fontWeight: "700",
          lineHeight: "1.2",
          display: "flex",
          alignItems: "baseline",
          gap: "4px"
        }}
      >
        {value}
        {unit && (
          <span style={{
            fontSize: "14px",
            color: "var(--muted)",
            fontWeight: "400"
          }}>
            {unit}
          </span>
        )}
      </div>

      {/* Info tooltip */}
      {infoTooltip && (
        <div style={{
          position: "absolute",
          top: "8px",
          right: "8px",
          width: "16px",
          height: "16px",
          borderRadius: "50%",
          background: "var(--glass)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "10px",
          color: "var(--muted)",
          cursor: "help"
        }}>
          i
        </div>
      )}

      {/* Threshold indicator */}
      {threshold && typeof value === "number" && (
        <div style={{
          position: "absolute",
          bottom: "8px",
          right: "8px",
          width: "8px",
          height: "8px",
          borderRadius: "50%",
          background: value >= threshold.danger ? "var(--danger)" : 
                     value >= threshold.warning ? "var(--warning)" : "var(--accent)"
        }} />
      )}
    </div>
  );
};

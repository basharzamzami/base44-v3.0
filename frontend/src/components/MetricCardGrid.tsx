import React from "react";
import { MetricCard } from "./MetricCard";

interface Metric {
  id: string;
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
}

interface MetricCardGridProps {
  metrics: Metric[];
  onMetricClick?: (metricId: string) => void;
  compact?: boolean;
}

export const MetricCardGrid: React.FC<MetricCardGridProps> = ({
  metrics,
  onMetricClick,
  compact = false
}) => {
  return (
    <div 
      className="metric-grid"
      style={{
        display: "grid",
        gridTemplateColumns: compact 
          ? "repeat(auto-fit, minmax(150px, 1fr))" 
          : "repeat(auto-fit, minmax(200px, 1fr))",
        gap: "var(--space-sm)",
        marginBottom: "var(--space-md)"
      }}
    >
      {metrics.map((metric) => (
        <MetricCard
          key={metric.id}
          label={metric.label}
          value={metric.value}
          delta={metric.delta}
          color={metric.color}
          unit={metric.unit}
          trend={metric.trend}
          threshold={metric.threshold}
          infoTooltip={metric.infoTooltip}
          onClick={() => onMetricClick?.(metric.id)}
        />
      ))}
    </div>
  );
};

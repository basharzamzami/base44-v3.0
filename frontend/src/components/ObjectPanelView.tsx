import React from "react";

interface ObjectData {
  id: string;
  title: string;
  type: string;
  status: "active" | "warning" | "danger" | "muted";
  summary: string;
  metrics?: Array<{
    label: string;
    value: string | number;
    unit?: string;
  }>;
  timeline?: Array<{
    timestamp: string;
    event: string;
    user: string;
  }>;
  relatedObjects?: Array<{
    id: string;
    type: string;
    name: string;
  }>;
}

interface ObjectPanelViewProps {
  open: boolean;
  onClose: () => void;
  data?: ObjectData;
  onAction?: (actionId: string, payload: any) => void;
}

export const ObjectPanelView: React.FC<ObjectPanelViewProps> = ({
  open,
  onClose,
  data,
  onAction
}) => {
  if (!open) return null;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "var(--accent)";
      case "warning": return "var(--warning)";
      case "danger": return "var(--danger)";
      case "muted": return "var(--muted)";
      default: return "var(--muted)";
    }
  };

  const handleAction = (actionId: string) => {
    onAction?.(actionId, { objectId: data?.id, objectType: data?.type });
  };

  return (
    <div 
      role="dialog" 
      aria-modal="true" 
      style={{
        position: "fixed",
        right: 20,
        top: 80,
        width: 420,
        height: "75vh",
        zIndex: 1200,
        boxShadow: "var(--shadow-lg)",
        background: "var(--surface-800)",
        border: "var(--border-1)",
        borderRadius: "var(--radius-sm)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden"
      }}
      className="card"
    >
      {/* Header */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "var(--space-md)",
        borderBottom: "var(--border-1)",
        background: "linear-gradient(180deg, rgba(255,255,255,0.02), transparent)"
      }}>
        <div>
          <div style={{
            fontWeight: 700,
            color: "var(--text-1)",
            fontSize: "16px",
            marginBottom: "4px"
          }}>
            {data?.title ?? "Object Title"}
          </div>
          <div style={{
            fontSize: "12px",
            color: "var(--muted)",
            textTransform: "uppercase",
            letterSpacing: "0.5px"
          }}>
            {data?.type ?? "Unknown Type"}
          </div>
        </div>
        <button
          onClick={onClose}
          style={{
            background: "transparent",
            border: "none",
            color: "var(--muted)",
            cursor: "pointer",
            padding: "8px",
            borderRadius: "var(--radius-sm)",
            fontSize: "18px",
            transition: "all 0.2s ease"
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "var(--glass)";
            e.currentTarget.style.color = "var(--text-1)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.color = "var(--muted)";
          }}
          aria-label="Close panel"
        >
          ✕
        </button>
      </div>

      {/* Content */}
      <div style={{
        flex: 1,
        padding: "var(--space-md)",
        overflow: "auto",
        display: "flex",
        flexDirection: "column",
        gap: "var(--space-md)"
      }}>
        {/* Status */}
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--space-xs)"
        }}>
          <div style={{
            width: "8px",
            height: "8px",
            borderRadius: "50%",
            background: getStatusColor(data?.status ?? "muted")
          }} />
          <span style={{
            color: "var(--muted)",
            fontSize: "12px",
            textTransform: "uppercase",
            letterSpacing: "0.5px"
          }}>
            Status: <span style={{ color: getStatusColor(data?.status ?? "muted") }}>Active</span>
          </span>
        </div>

        {/* Summary */}
        <div>
          <div style={{
            color: "var(--text-2)",
            fontSize: "14px",
            lineHeight: "1.5"
          }}>
            {data?.summary ?? "Quick summary and context information goes here. This provides essential details about the selected object."}
          </div>
        </div>

        {/* Metrics */}
        {data?.metrics && data.metrics.length > 0 && (
          <div>
            <div style={{
              color: "var(--muted)",
              fontSize: "12px",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              marginBottom: "var(--space-xs)"
            }}>
              Key Metrics
            </div>
            <div style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "var(--space-xs)"
            }}>
              {data.metrics.map((metric, index) => (
                <div key={index} style={{
                  background: "var(--glass)",
                  padding: "var(--space-xs)",
                  borderRadius: "var(--radius-sm)",
                  textAlign: "center"
                }}>
                  <div style={{
                    color: "var(--text-1)",
                    fontSize: "16px",
                    fontWeight: "600"
                  }}>
                    {metric.value}{metric.unit}
                  </div>
                  <div style={{
                    color: "var(--muted)",
                    fontSize: "10px",
                    textTransform: "uppercase"
                  }}>
                    {metric.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Timeline */}
        {data?.timeline && data.timeline.length > 0 && (
          <div>
            <div style={{
              color: "var(--muted)",
              fontSize: "12px",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              marginBottom: "var(--space-xs)"
            }}>
              Recent Activity
            </div>
            <div style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--space-xs)"
            }}>
              {data.timeline.slice(0, 3).map((event, index) => (
                <div key={index} style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--space-xs)",
                  padding: "var(--space-xs)",
                  background: "var(--glass)",
                  borderRadius: "var(--radius-sm)"
                }}>
                  <div style={{
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    background: "var(--primary)"
                  }} />
                  <div style={{ flex: 1 }}>
                    <div style={{
                      color: "var(--text-2)",
                      fontSize: "12px"
                    }}>
                      {event.event}
                    </div>
                    <div style={{
                      color: "var(--muted)",
                      fontSize: "10px"
                    }}>
                      {event.timestamp} • {event.user}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Related Objects */}
        {data?.relatedObjects && data.relatedObjects.length > 0 && (
          <div>
            <div style={{
              color: "var(--muted)",
              fontSize: "12px",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              marginBottom: "var(--space-xs)"
            }}>
              Related Objects
            </div>
            <div style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--space-xs)"
            }}>
              {data.relatedObjects.slice(0, 3).map((obj, index) => (
                <div key={index} style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--space-xs)",
                  padding: "var(--space-xs)",
                  background: "var(--glass)",
                  borderRadius: "var(--radius-sm)",
                  cursor: "pointer",
                  transition: "background 0.2s ease"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(255,255,255,0.08)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "var(--glass)";
                }}>
                  <div style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "2px",
                    background: "var(--accent)"
                  }} />
                  <div style={{ flex: 1 }}>
                    <div style={{
                      color: "var(--text-2)",
                      fontSize: "12px",
                      fontWeight: "500"
                    }}>
                      {obj.name}
                    </div>
                    <div style={{
                      color: "var(--muted)",
                      fontSize: "10px"
                    }}>
                      {obj.type}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div style={{
        padding: "var(--space-md)",
        borderTop: "var(--border-1)",
        background: "linear-gradient(180deg, transparent, rgba(255,255,255,0.02))",
        display: "flex",
        gap: "var(--space-xs)"
      }}>
        <button
          onClick={() => handleAction("create_task")}
          className="btn"
          style={{
            flex: 1,
            padding: "var(--space-xs) var(--space-sm)",
            fontSize: "12px",
            fontWeight: "600"
          }}
        >
          Create Task
        </button>
        <button
          onClick={() => handleAction("run_scenario")}
          className="btn btn-secondary"
          style={{
            flex: 1,
            padding: "var(--space-xs) var(--space-sm)",
            fontSize: "12px",
            fontWeight: "600"
          }}
        >
          Run Scenario
        </button>
        <button
          onClick={() => handleAction("open_full")}
          className="btn btn-secondary"
          style={{
            padding: "var(--space-xs) var(--space-sm)",
            fontSize: "12px",
            fontWeight: "600"
          }}
        >
          Open Full
        </button>
      </div>
    </div>
  );
};

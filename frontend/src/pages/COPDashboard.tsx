import React, { useState, useEffect } from "react";
import { TopNavBar } from "../components/TopNavBar";
import { LeftRail } from "../components/LeftRail";
import { MapWidget } from "../components/MapWidget";
import { MetricCardGrid } from "../components/MetricCardGrid";
import { ObjectPanelView } from "../components/ObjectPanelView";
import copLayout from "../layouts/cop-dashboard.json";

interface FilterState {
  [key: string]: any;
}

interface Task {
  id: string;
  title: string;
  priority: "low" | "medium" | "high" | "critical";
  due: string;
  assignee: string;
}

interface TableColumn {
  id: string;
  label: string;
  width?: string;
}

interface TableRow {
  id: string;
  [key: string]: any;
}

const COPDashboard: React.FC = () => {
  const [activePanel, setActivePanel] = useState<string | null>(null);
  const [selectedObject, setSelectedObject] = useState<any>(null);
  const [filterState, setFilterState] = useState<FilterState>({});
  const [tasks] = useState<Task[]>(copLayout.layout.main.grid.areas.find(a => a.name === "tasks")?.props.tasks || []);
  const [tableData] = useState<{columns: TableColumn[], rows: TableRow[]}>({
    columns: copLayout.layout.main.grid.areas.find(a => a.name === "table")?.props.columns || [],
    rows: copLayout.layout.main.grid.areas.find(a => a.name === "table")?.props.rows || []
  });

  const handleFeatureClick = (feature: any) => {
    setSelectedObject({
      id: feature.id,
      title: feature.properties.name || feature.id,
      type: feature.type,
      status: feature.properties.status || "active",
      summary: `Details for ${feature.properties.name || feature.id}. This object is currently ${feature.properties.status || "active"} and requires attention.`,
      metrics: [
        { label: "Capacity", value: feature.properties.capacity || "N/A" },
        { label: "Status", value: feature.properties.status || "Unknown" }
      ],
      timeline: [
        { timestamp: "2 min ago", event: "Status updated", user: "System" },
        { timestamp: "1 hour ago", event: "Created", user: "Alex Kim" }
      ]
    });
    setActivePanel("object_panel");
  };

  const handleMetricClick = (metricId: string) => {
    console.log("Metric clicked:", metricId);
    // Could open a detailed view or filter the map/table
  };

  const handleFilterChange = (filterId: string, value: any) => {
    setFilterState(prev => ({
      ...prev,
      [filterId]: value
    }));
  };

  const handleAction = (actionId: string, payload: any) => {
    console.log("Action triggered:", actionId, payload);
    switch (actionId) {
      case "create_task":
        // Open task creation modal
        break;
      case "run_scenario":
        // Open scenario runner modal
        break;
      case "open_full":
        // Navigate to full object view
        break;
    }
  };

  const handleSearch = (query: string) => {
    console.log("Search query:", query);
    // Implement search functionality
  };

  const handleNavigate = (item: string) => {
    console.log("Navigate to:", item);
    // Implement navigation
  };

  return (
    <div className="app-shell">
      {/* Top Navigation */}
      <TopNavBar
        workspaceName={copLayout.layout.topNav.props.workspaceName}
        user={copLayout.layout.topNav.props.user}
        notificationsCount={copLayout.layout.topNav.props.notificationsCount}
        quickSearchEnabled={copLayout.layout.topNav.props.quickSearchEnabled}
        onSearch={handleSearch}
        onOpenNotifications={() => console.log("Open notifications")}
        onUserMenu={() => console.log("Open user menu")}
      />

      {/* Left Rail */}
      <LeftRail
        active={copLayout.layout.leftRail.props.activeItem}
        onNavigate={handleNavigate}
        collapsed={copLayout.layout.leftRail.props.collapsed}
      />

      {/* Main Canvas */}
      <div className="main-canvas">
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(12, 1fr)",
          gap: "var(--space-md)",
          height: "100%"
        }}>
          {/* Map Widget - Left Column */}
          <div style={{
            gridColumn: "1 / 8",
            gridRow: "1 / 6"
          }}>
            <MapWidget
              layers={copLayout.layout.main.grid.areas.find(a => a.name === "map")?.props.layers}
              center={[
                copLayout.layout.main.grid.areas.find(a => a.name === "map")?.props.center.lat || 37.7749,
                copLayout.layout.main.grid.areas.find(a => a.name === "map")?.props.center.lng || -122.4194
              ]}
              zoom={copLayout.layout.main.grid.areas.find(a => a.name === "map")?.props.zoom || 10}
              height={copLayout.layout.main.grid.areas.find(a => a.name === "map")?.props.height || "500px"}
              onFeatureClick={handleFeatureClick}
              onAreaSelect={(bounds) => console.log("Area selected:", bounds)}
              onLayerToggle={(layerId, enabled) => console.log("Layer toggled:", layerId, enabled)}
            />
          </div>

          {/* Right Column - Metrics, Filters, Tasks */}
          <div style={{
            gridColumn: "8 / 13",
            gridRow: "1 / 6",
            display: "flex",
            flexDirection: "column",
            gap: "var(--space-md)"
          }}>
            {/* Metrics */}
            <div style={{ gridRow: "1 / 2" }}>
              <MetricCardGrid
                metrics={copLayout.layout.main.grid.areas.find(a => a.name === "metrics")?.props.metrics || []}
                onMetricClick={handleMetricClick}
              />
            </div>

            {/* Filters */}
            <div style={{ gridRow: "2 / 5", flex: 1 }}>
              <div className="card" style={{ height: "100%", padding: "var(--space-md)" }}>
                <h3 style={{
                  color: "var(--text-1)",
                  fontSize: "14px",
                  fontWeight: "600",
                  marginBottom: "var(--space-md)",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px"
                }}>
                  Filters
                </h3>
                <div className="filter-list">
                  {copLayout.layout.main.grid.areas.find(a => a.name === "filters")?.props.filters.map((filter: any) => (
                    <div key={filter.id} className="filter-item">
                      <label className="filter-label">{filter.label}</label>
                      {filter.type === "select" ? (
                        <select
                          className="input"
                          value={filterState[filter.id] || ""}
                          onChange={(e) => handleFilterChange(filter.id, e.target.value)}
                        >
                          <option value="">All</option>
                          {filter.options.map((option: any) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      ) : filter.type === "date" ? (
                        <input
                          type="date"
                          className="input"
                          value={filterState[filter.id] || ""}
                          onChange={(e) => handleFilterChange(filter.id, e.target.value)}
                        />
                      ) : filter.type === "range" ? (
                        <input
                          type="range"
                          min={filter.min}
                          max={filter.max}
                          className="input"
                          value={filterState[filter.id] || filter.min}
                          onChange={(e) => handleFilterChange(filter.id, parseInt(e.target.value))}
                        />
                      ) : (
                        <input
                          type="text"
                          className="input"
                          placeholder={`Filter by ${filter.label}`}
                          value={filterState[filter.id] || ""}
                          onChange={(e) => handleFilterChange(filter.id, e.target.value)}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Tasks */}
            <div style={{ gridRow: "5 / 6" }}>
              <div className="card" style={{ height: "100%", padding: "var(--space-md)" }}>
                <h3 style={{
                  color: "var(--text-1)",
                  fontSize: "14px",
                  fontWeight: "600",
                  marginBottom: "var(--space-md)",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px"
                }}>
                  Task Inbox
                </h3>
                <div className="activity-feed">
                  {tasks.map((task) => (
                    <div key={task.id} className="activity-item">
                      <div style={{
                        width: "8px",
                        height: "8px",
                        borderRadius: "50%",
                        background: task.priority === "critical" ? "var(--danger)" :
                                   task.priority === "high" ? "var(--warning)" :
                                   task.priority === "medium" ? "var(--primary)" : "var(--muted)"
                      }} />
                      <div style={{ flex: 1 }}>
                        <div style={{
                          color: "var(--text-2)",
                          fontSize: "12px",
                          fontWeight: "500"
                        }}>
                          {task.title}
                        </div>
                        <div style={{
                          color: "var(--muted)",
                          fontSize: "10px"
                        }}>
                          Due: {task.due} • {task.assignee}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Object Table - Bottom Full Width */}
          <div style={{
            gridColumn: "1 / 13",
            gridRow: "6 / 10"
          }}>
            <div className="card" style={{ height: "100%", padding: "var(--space-md)" }}>
              <h3 style={{
                color: "var(--text-1)",
                fontSize: "14px",
                fontWeight: "600",
                marginBottom: "var(--space-md)",
                textTransform: "uppercase",
                letterSpacing: "0.5px"
              }}>
                Objects
              </h3>
              <div style={{ overflow: "auto", height: "calc(100% - 40px)" }}>
                <table className="table">
                  <thead>
                    <tr>
                      {tableData.columns.map((column) => (
                        <th key={column.id} style={{ width: column.width }}>
                          {column.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tableData.rows.map((row) => (
                      <tr 
                        key={row.id}
                        onClick={() => handleFeatureClick({
                          id: row.id,
                          properties: { name: row.c2, status: row.c3 },
                          type: "object"
                        })}
                        style={{ cursor: "pointer" }}
                      >
                        {tableData.columns.map((column) => (
                          <td key={column.id}>
                            {row[column.id]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Object Panel View */}
      <ObjectPanelView
        open={activePanel === "object_panel"}
        onClose={() => setActivePanel(null)}
        data={selectedObject}
        onAction={handleAction}
      />
    </div>
  );
};

export default COPDashboard;

import React, { useState } from "react";

interface TopNavBarProps {
  workspace?: string;
  user?: {
    name: string;
    avatar?: string;
  };
  notificationsCount?: number;
  quickSearchEnabled?: boolean;
  onSearch?: (query: string) => void;
  onOpenNotifications?: () => void;
  onUserMenu?: () => void;
}

export const TopNavBar: React.FC<TopNavBarProps> = ({
  workspace = "Ops HQ",
  user,
  notificationsCount = 0,
  quickSearchEnabled = true,
  onSearch,
  onOpenNotifications,
  onUserMenu
}) => {
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch?.(searchQuery);
  };

  return (
    <div className="top-nav card" role="navigation" aria-label="Top navigation">
      {/* Logo and Workspace */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div 
          style={{
            width: 36,
            height: 36,
            borderRadius: 8,
            background: "var(--primary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "white",
            fontWeight: "bold",
            fontSize: "16px"
          }}
        >
          MP
        </div>
        <div style={{ fontWeight: 700, color: "var(--text-1)", fontSize: "16px" }}>
          {workspace}
        </div>
      </div>

      {/* Center Search */}
      {quickSearchEnabled && (
        <div style={{ flex: 1, maxWidth: 400, margin: "0 auto" }}>
          <form onSubmit={handleSearch}>
            <input
              type="text"
              placeholder="Search objects, workflows, models..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input"
              style={{
                background: "var(--surface-700)",
                border: "var(--border-1)",
                borderRadius: "var(--radius-sm)",
                padding: "8px 12px",
                color: "var(--text-1)",
                fontSize: "var(--body-size)",
                width: "100%"
              }}
            />
          </form>
        </div>
      )}

      {/* Right Side Actions */}
      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 12 }}>
        {/* Notifications */}
        <button
          onClick={onOpenNotifications}
          style={{
            position: "relative",
            background: "transparent",
            border: "none",
            color: "var(--text-2)",
            cursor: "pointer",
            padding: "8px",
            borderRadius: "var(--radius-sm)",
            transition: "background 0.2s ease"
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "var(--glass)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
          }}
        >
          🔔
          {notificationsCount > 0 && (
            <span
              style={{
                position: "absolute",
                top: 4,
                right: 4,
                background: "var(--danger)",
                color: "white",
                borderRadius: "50%",
                width: 16,
                height: 16,
                fontSize: "10px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "bold"
              }}
            >
              {notificationsCount > 9 ? "9+" : notificationsCount}
            </span>
          )}
        </button>

        {/* User Menu */}
        <button
          onClick={onUserMenu}
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            background: "var(--glass)",
            border: "var(--border-1)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--text-1)",
            cursor: "pointer",
            transition: "all 0.2s ease"
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "var(--primary)";
            e.currentTarget.style.transform = "scale(1.05)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "var(--glass)";
            e.currentTarget.style.transform = "scale(1)";
          }}
        >
          {user?.avatar ? (
            <img
              src={user.avatar}
              alt={user.name}
              style={{ width: "100%", height: "100%", borderRadius: "50%" }}
            />
          ) : (
            user?.name?.[0]?.toUpperCase() ?? "U"
          )}
        </button>
      </div>
    </div>
  );
};

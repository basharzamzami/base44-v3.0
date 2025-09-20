# Mini-Palantir Design System

## 🎨 **OVERVIEW**

This design system provides the exact enterprise, data-dense look and feel that buyers expect from a Palantir-like platform. It features dark, cold neutrals, clear typography, dense data surfaces, compact cards, high-contrast metric values, tabular UIs, and slide-over object panels.

## 🚀 **QUICK START**

### 1. Import the Theme
```css
@import './styles/theme.css';
```

### 2. Use the App Shell
```jsx
import { TopNavBar } from './components/TopNavBar';
import { LeftRail } from './components/LeftRail';
import { COPDashboard } from './pages/COPDashboard';

function App() {
  return (
    <div className="app-shell">
      <TopNavBar workspaceName="Ops HQ" user={{name: "Alex Kim"}} />
      <LeftRail active="cop" />
      <COPDashboard />
    </div>
  );
}
```

### 3. Add Components
```jsx
import { MetricCard } from './components/MetricCard';
import { MapWidget } from './components/MapWidget';
import { ObjectPanelView } from './components/ObjectPanelView';

// Metric cards
<MetricCard 
  label="Delayed Shipments" 
  value={12} 
  delta="+3" 
  trend="up" 
/>

// Map widget
<MapWidget 
  center={[37.7749, -122.4194]} 
  zoom={10}
  onFeatureClick={(feature) => console.log(feature)}
/>

// Object panel
<ObjectPanelView 
  open={true} 
  data={objectData} 
  onClose={() => setOpen(false)} 
/>
```

## 🎨 **DESIGN TOKENS**

### Colors
```css
:root {
  /* Backgrounds */
  --bg-900: #0b1320;     /* page background */
  --surface-800: #0f1a2b; /* panels */
  --surface-700: #152131;
  
  /* Text */
  --text-1: #e6eef8;     /* primary text */
  --text-2: #b9c6d8;     /* secondary text */
  --muted: #95a0ac;      /* muted text */
  
  /* Semantic Colors */
  --primary: #0b74ff;    /* primary actions */
  --accent: #00b37d;     /* success/positive */
  --warning: #ff9f00;    /* warnings */
  --danger: #ff4d4f;     /* errors/danger */
  
  /* Effects */
  --glass: rgba(255,255,255,0.04);
}
```

### Typography
```css
:root {
  --font-sans: "Inter", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --h1-size: 20px;
  --h2-size: 16px;
  --body-size: 13px;
  --mono-size: 12px;
}
```

### Spacing (8px Grid)
```css
:root {
  --space-xxs: 4px;
  --space-xs: 8px;
  --space-sm: 12px;
  --space-md: 16px;
  --space-lg: 24px;
  --space-xl: 32px;
}
```

### Shadows & Elevation
```css
:root {
  --shadow-sm: 0 1px 2px rgba(2,6,23,0.6);
  --shadow-lg: 0 10px 30px rgba(2,6,23,0.6);
}
```

## 🧩 **COMPONENTS**

### TopNavBar
Enterprise navigation bar with workspace branding, search, and user controls.

**Props:**
- `workspaceName?: string` - Workspace display name
- `user?: {name: string, avatar?: string}` - User info
- `notificationsCount?: number` - Badge count
- `quickSearchEnabled?: boolean` - Show search bar
- `onSearch?: (query: string) => void` - Search handler
- `onOpenNotifications?: () => void` - Notifications handler
- `onUserMenu?: () => void` - User menu handler

**Example:**
```jsx
<TopNavBar
  workspaceName="Healthcare System"
  user={{name: "Dr. Sarah Chen"}}
  notificationsCount={5}
  onSearch={(query) => console.log(query)}
/>
```

### LeftRail
Collapsible navigation rail with main app sections.

**Props:**
- `active?: string` - Currently active section
- `onNavigate?: (id: string) => void` - Navigation handler
- `collapsed?: boolean` - Collapsed state

**Example:**
```jsx
<LeftRail
  active="cop"
  onNavigate={(section) => setActiveSection(section)}
  collapsed={false}
/>
```

### MetricCard
High-contrast metric display with trends and thresholds.

**Props:**
- `label: string` - Metric label
- `value: string | number` - Metric value
- `delta?: string` - Change indicator (+3, -2, etc.)
- `color?: string` - Custom color override
- `unit?: string` - Value unit (%)
- `trend?: "up" | "down" | "stable"` - Trend direction
- `threshold?: {warning: number, danger: number}` - Color thresholds
- `onClick?: () => void` - Click handler

**Example:**
```jsx
<MetricCard
  label="Capacity Utilization"
  value={84}
  unit="%"
  delta="+5%"
  trend="up"
  threshold={{warning: 80, danger: 95}}
  onClick={() => openDetails()}
/>
```

### MetricCardGrid
Responsive grid layout for metric cards.

**Props:**
- `metrics: Metric[]` - Array of metric objects
- `onMetricClick?: (metricId: string) => void` - Click handler
- `compact?: boolean` - Compact layout mode

**Example:**
```jsx
<MetricCardGrid
  metrics={[
    {id: "m1", label: "Delayed", value: 12, delta: "+3"},
    {id: "m2", label: "Capacity", value: 84, unit: "%"}
  ]}
  onMetricClick={(id) => console.log(id)}
/>
```

### MapWidget
Interactive map component with layers and features.

**Props:**
- `layers?: MapLayer[]` - Map layers configuration
- `center?: [number, number]` - Map center coordinates
- `zoom?: number` - Initial zoom level
- `selectedFeatureId?: string` - Selected feature
- `onFeatureClick?: (feature: MapFeature) => void` - Feature click
- `onAreaSelect?: (bounds: any) => void` - Area selection
- `onLayerToggle?: (layerId: string, enabled: boolean) => void` - Layer toggle

**Example:**
```jsx
<MapWidget
  layers={[
    {id: "assets", name: "Assets", enabled: true, type: "geojson"},
    {id: "alerts", name: "Alerts", enabled: true, type: "geojson"}
  ]}
  center={[37.7749, -122.4194]}
  zoom={10}
  onFeatureClick={(feature) => setSelectedObject(feature)}
/>
```

### ObjectPanelView
Slide-over panel for quick object details and actions.

**Props:**
- `open: boolean` - Panel visibility
- `onClose: () => void` - Close handler
- `data?: ObjectData` - Object data
- `onAction?: (actionId: string, payload: any) => void` - Action handler

**Example:**
```jsx
<ObjectPanelView
  open={selectedObject !== null}
  onClose={() => setSelectedObject(null)}
  data={selectedObject}
  onAction={(action, payload) => handleAction(action, payload)}
/>
```

## 📐 **LAYOUT SYSTEM**

### App Shell Grid
```css
.app-shell {
  display: grid;
  grid-template-columns: 72px 1fr;
  grid-template-rows: 56px 1fr;
  grid-template-areas:
    "nav nav"
    "rail main";
  min-height: 100vh;
}
```

### Responsive Breakpoints
- **Desktop (≥1200px)**: Full layout with left rail
- **Tablet (768-1199px)**: Collapsed rail, stacked widgets
- **Mobile (<768px)**: Single column, full-screen panels

### Grid Areas
- **Top Navigation**: Full width header
- **Left Rail**: Fixed width navigation
- **Main Canvas**: Flexible content area
- **Map Widget**: Left column (7/12 width)
- **Right Widgets**: Stacked in right column (5/12 width)
- **Object Table**: Full width bottom section

## 🎯 **INTERACTION PATTERNS**

### Map → Panel → Task Flow
1. User clicks map feature
2. ObjectPanelView slides in from right
3. User clicks "Create Task" button
4. Task created and added to TaskInbox

### Anomaly → Triage → Action Flow
1. Anomaly appears in AlertCenter
2. User opens anomaly details
3. System suggests playbook
4. User simulates then executes action

### Search → Filter → Select Flow
1. User types in global search
2. Results filtered by current context
3. User selects object from results
4. ObjectPanelView opens with details

## 🎨 **VISUAL GUIDELINES**

### Data Density
- **Compact spacing** with 8px grid system
- **Dense tables** with minimal padding
- **Tight typography** with clear hierarchy
- **High contrast** for accessibility

### Color Usage
- **Primary blue** (#0b74ff) for actions and highlights
- **Success green** (#00b37d) for positive metrics
- **Warning orange** (#ff9f00) for attention items
- **Danger red** (#ff4d4f) for critical issues
- **Muted gray** (#95a0ac) for secondary text

### Typography Hierarchy
- **H1 (20px)**: Page titles and major headings
- **H2 (16px)**: Section headers and card titles
- **Body (13px)**: Standard text and labels
- **Mono (12px)**: Code, IDs, and technical data

### Interactive States
- **Hover**: Subtle background change with elevation
- **Active**: Primary color background
- **Focus**: Blue outline for keyboard navigation
- **Disabled**: Muted colors with reduced opacity

## ♿ **ACCESSIBILITY**

### Color Contrast
- All text meets WCAG AA standards (4.5:1 ratio)
- High contrast mode support
- Color is not the only indicator of state

### Keyboard Navigation
- Tab order follows logical flow
- Focus indicators are clearly visible
- All interactive elements are keyboard accessible

### Screen Readers
- Semantic HTML elements
- ARIA labels for complex components
- Live regions for dynamic content updates

## 🚀 **STORYBOOK**

View all components in Storybook:

```bash
npm run storybook
```

### Available Stories
- **MetricCard**: Various states and configurations
- **TopNavBar**: Different user and notification states
- **LeftRail**: Collapsed and expanded states
- **MapWidget**: With different layer configurations
- **ObjectPanelView**: With sample data

## 📱 **RESPONSIVE DESIGN**

### Desktop (≥1200px)
- Full grid layout with left rail
- Map takes 7/12 columns
- Right widgets stacked vertically
- Object table spans full width

### Tablet (768-1199px)
- Collapsed left rail (icons only)
- Map takes full width top
- Right widgets below map
- Object panel slides over

### Mobile (<768px)
- Hidden left rail
- Single column layout
- Full-screen object panels
- Swipe gestures for navigation

## 🎨 **CUSTOMIZATION**

### Theme Override
```css
:root {
  --primary: #your-color;
  --accent: #your-color;
  --bg-900: #your-color;
}
```

### Component Variants
```jsx
// Compact metric card
<MetricCard compact={true} />

// Collapsed navigation
<LeftRail collapsed={true} />

// Custom map height
<MapWidget height="600px" />
```

## 🔧 **DEVELOPMENT**

### Adding New Components
1. Create component file in `src/components/`
2. Add TypeScript interfaces
3. Use design tokens from `theme.css`
4. Create Storybook story
5. Add to component exports

### Layout Modifications
1. Update grid areas in `cop-dashboard.json`
2. Modify CSS grid in `theme.css`
3. Update component positioning
4. Test responsive behavior

### Design Token Updates
1. Modify values in `:root` selector
2. Update component styles
3. Test across all components
4. Update Storybook stories

## 📚 **RESOURCES**

- **Figma Design**: [Link to design files]
- **Component Library**: [Storybook URL]
- **Design Tokens**: [Design system documentation]
- **Accessibility Guide**: [WCAG compliance notes]

## 🎉 **CONCLUSION**

This design system provides everything needed to build a Palantir-like enterprise data platform with:

- ✅ **Enterprise-grade visual design**
- ✅ **High data density and information clarity**
- ✅ **Consistent interaction patterns**
- ✅ **Full accessibility compliance**
- ✅ **Responsive design for all devices**
- ✅ **Easy customization and theming**

**Ready to build the next generation of enterprise data platforms!** 🚀✨

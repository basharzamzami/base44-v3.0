# Mini-Palantir UI Implementation Guide

## 🎯 **OVERVIEW**

This guide provides step-by-step instructions for implementing the Palantir-inspired design system in your Mini-Palantir platform. The system delivers the exact enterprise, data-dense look and feel that buyers expect.

## 🚀 **IMPLEMENTATION STEPS**

### Step 1: Install Dependencies

```bash
# Install Storybook for component development
npm install --save-dev @storybook/react @storybook/react-vite @storybook/addon-essentials @storybook/addon-interactions

# Install additional UI libraries (if needed)
npm install @types/react @types/react-dom
```

### Step 2: Set Up Theme System

1. **Copy theme.css** to your project:
   ```bash
   cp frontend/src/styles/theme.css ./src/styles/
   ```

2. **Import in your main CSS**:
   ```css
   @import './styles/theme.css';
   ```

3. **Update your main App component**:
   ```jsx
   import './styles/theme.css';
   
   function App() {
     return (
       <div className="app-shell">
         {/* Your app content */}
       </div>
     );
   }
   ```

### Step 3: Implement Core Components

#### TopNavBar Component
```jsx
// Copy TopNavBar.tsx to your components folder
import { TopNavBar } from './components/TopNavBar';

// Use in your layout
<TopNavBar
  workspaceName="Your Workspace"
  user={{name: "User Name"}}
  notificationsCount={5}
  onSearch={(query) => handleSearch(query)}
/>
```

#### LeftRail Component
```jsx
// Copy LeftRail.tsx to your components folder
import { LeftRail } from './components/LeftRail';

// Use in your layout
<LeftRail
  active="cop"
  onNavigate={(section) => setActiveSection(section)}
/>
```

#### MetricCard Component
```jsx
// Copy MetricCard.tsx to your components folder
import { MetricCard } from './components/MetricCard';

// Use in your dashboard
<MetricCard
  label="Delayed Shipments"
  value={12}
  delta="+3"
  trend="up"
  color="var(--danger)"
/>
```

### Step 4: Set Up Layout System

#### App Shell Structure
```jsx
function App() {
  return (
    <div className="app-shell">
      <TopNavBar {...topNavProps} />
      <LeftRail {...leftRailProps} />
      <div className="main-canvas">
        {/* Your main content */}
      </div>
    </div>
  );
}
```

#### Grid Layout for COP Dashboard
```jsx
function COPDashboard() {
  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(12, 1fr)",
      gap: "var(--space-md)",
      height: "100%"
    }}>
      {/* Map - 7 columns */}
      <div style={{ gridColumn: "1 / 8", gridRow: "1 / 6" }}>
        <MapWidget {...mapProps} />
      </div>
      
      {/* Right widgets - 5 columns */}
      <div style={{ gridColumn: "8 / 13", gridRow: "1 / 6" }}>
        <MetricCardGrid {...metricsProps} />
        <FilterListWidget {...filtersProps} />
        <TaskInbox {...tasksProps} />
      </div>
      
      {/* Table - full width */}
      <div style={{ gridColumn: "1 / 13", gridRow: "6 / 10" }}>
        <ObjectTable {...tableProps} />
      </div>
    </div>
  );
}
```

### Step 5: Configure Storybook

1. **Set up Storybook configuration**:
   ```bash
   npx storybook init
   ```

2. **Copy .storybook files**:
   ```bash
   cp frontend/.storybook/* ./.storybook/
   ```

3. **Add component stories**:
   ```bash
   cp frontend/src/components/*.stories.tsx ./src/components/
   ```

4. **Start Storybook**:
   ```bash
   npm run storybook
   ```

### Step 6: Implement Data Binding

#### API Integration
```jsx
// Create API service
const apiService = {
  getMetrics: async () => {
    const response = await fetch('/api/v1/metrics');
    return response.json();
  },
  
  getMapFeatures: async (bounds) => {
    const response = await fetch(`/api/v1/map/features?bounds=${bounds}`);
    return response.json();
  },
  
  getObjects: async (filters) => {
    const response = await fetch(`/api/v1/objects?${new URLSearchParams(filters)}`);
    return response.json();
  }
};

// Use in components
function COPDashboard() {
  const [metrics, setMetrics] = useState([]);
  const [mapFeatures, setMapFeatures] = useState([]);
  const [objects, setObjects] = useState([]);

  useEffect(() => {
    apiService.getMetrics().then(setMetrics);
    apiService.getMapFeatures().then(setMapFeatures);
    apiService.getObjects().then(setObjects);
  }, []);

  return (
    <div>
      <MetricCardGrid metrics={metrics} />
      <MapWidget features={mapFeatures} />
      <ObjectTable data={objects} />
    </div>
  );
}
```

### Step 7: Add Interactivity

#### Map Feature Click Handler
```jsx
const handleFeatureClick = (feature) => {
  // Open object panel
  setSelectedObject(feature);
  setPanelOpen(true);
};

<MapWidget onFeatureClick={handleFeatureClick} />
```

#### Object Panel Actions
```jsx
const handleAction = (actionId, payload) => {
  switch (actionId) {
    case 'create_task':
      createTask(payload);
      break;
    case 'run_scenario':
      runScenario(payload);
      break;
    case 'open_full':
      navigateToObject(payload.objectId);
      break;
  }
};

<ObjectPanelView onAction={handleAction} />
```

### Step 8: Implement Responsive Design

#### Mobile Breakpoints
```css
@media (max-width: 767px) {
  .app-shell {
    grid-template-columns: 1fr;
    grid-template-areas:
      "nav"
      "main";
  }
  
  .left-rail {
    display: none; /* Use bottom navigation */
  }
  
  .metric-grid {
    grid-template-columns: 1fr;
  }
}
```

#### Tablet Adjustments
```css
@media (max-width: 1199px) {
  .app-shell {
    grid-template-columns: 60px 1fr;
  }
  
  .left-rail {
    padding: var(--space-xs);
  }
}
```

### Step 9: Add Accessibility Features

#### Keyboard Navigation
```jsx
const handleKeyDown = (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    handleClick();
  }
};

<button onKeyDown={handleKeyDown} onClick={handleClick}>
  Action Button
</button>
```

#### ARIA Labels
```jsx
<div role="region" aria-label="Metric card for delayed shipments">
  <MetricCard label="Delayed Shipments" value={12} />
</div>
```

#### Screen Reader Support
```jsx
<div aria-live="polite" aria-atomic="true">
  {notifications.map(notification => (
    <div key={notification.id}>
      {notification.message}
    </div>
  ))}
</div>
```

### Step 10: Performance Optimization

#### Lazy Loading
```jsx
const COPDashboard = lazy(() => import('./pages/COPDashboard'));

function App() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <COPDashboard />
    </Suspense>
  );
}
```

#### Memoization
```jsx
const MetricCard = React.memo(({ label, value, delta }) => {
  return (
    <div className="card kpi">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      {delta && <div className="delta">{delta}</div>}
    </div>
  );
});
```

#### Virtual Scrolling for Large Tables
```jsx
import { FixedSizeList as List } from 'react-window';

const ObjectTable = ({ data }) => (
  <List
    height={400}
    itemCount={data.length}
    itemSize={50}
    itemData={data}
  >
    {({ index, style, data }) => (
      <div style={style}>
        <ObjectRow data={data[index]} />
      </div>
    )}
  </List>
);
```

## 🎨 **CUSTOMIZATION GUIDE**

### Theme Customization
```css
:root {
  /* Override primary color */
  --primary: #your-brand-color;
  
  /* Override background */
  --bg-900: #your-background-color;
  
  /* Add custom colors */
  --brand-accent: #your-accent-color;
}
```

### Component Variants
```jsx
// Compact metric card
<MetricCard compact={true} />

// Custom map height
<MapWidget height="600px" />

// Collapsed navigation
<LeftRail collapsed={true} />
```

### Layout Modifications
```json
{
  "layout": {
    "grid": {
      "columns": 12,
      "areas": [
        {
          "name": "map",
          "startCol": 1,
          "endCol": 9,
          "startRow": 1,
          "endRow": 6
        }
      ]
    }
  }
}
```

## 🧪 **TESTING STRATEGY**

### Unit Tests
```jsx
import { render, screen } from '@testing-library/react';
import { MetricCard } from './MetricCard';

test('renders metric card with correct values', () => {
  render(<MetricCard label="Test" value={42} delta="+5" />);
  
  expect(screen.getByText('Test')).toBeInTheDocument();
  expect(screen.getByText('42')).toBeInTheDocument();
  expect(screen.getByText('+5')).toBeInTheDocument();
});
```

### Integration Tests
```jsx
import { render, screen, fireEvent } from '@testing-library/react';
import { COPDashboard } from './COPDashboard';

test('opens object panel when map feature is clicked', () => {
  render(<COPDashboard />);
  
  const mapFeature = screen.getByTestId('map-feature-1');
  fireEvent.click(mapFeature);
  
  expect(screen.getByTestId('object-panel')).toBeInTheDocument();
});
```

### Visual Regression Tests
```jsx
import { render } from '@testing-library/react';
import { MetricCard } from './MetricCard';

test('metric card matches snapshot', () => {
  const { container } = render(
    <MetricCard label="Test" value={42} delta="+5" />
  );
  
  expect(container.firstChild).toMatchSnapshot();
});
```

## 🚀 **DEPLOYMENT CHECKLIST**

### Pre-deployment
- [ ] All components render correctly
- [ ] Responsive design works on all devices
- [ ] Accessibility features are functional
- [ ] Performance is optimized
- [ ] Tests are passing
- [ ] Storybook is up to date

### Production Build
```bash
# Build for production
npm run build

# Test production build
npm run preview

# Deploy to your hosting platform
npm run deploy
```

### Monitoring
- [ ] Set up error tracking (Sentry, etc.)
- [ ] Monitor performance metrics
- [ ] Track user interactions
- [ ] Set up accessibility monitoring

## 📚 **RESOURCES**

### Documentation
- [Design System Guide](./DESIGN_SYSTEM.md)
- [Component API Reference](./COMPONENT_API.md)
- [Accessibility Guidelines](./ACCESSIBILITY.md)

### Tools
- [Storybook](https://storybook.js.org/) - Component development
- [Chromatic](https://www.chromatic.com/) - Visual testing
- [axe-core](https://github.com/dequelabs/axe-core) - Accessibility testing

### Support
- [GitHub Issues](https://github.com/your-repo/issues)
- [Discord Community](https://discord.gg/your-community)
- [Documentation Site](https://docs.your-site.com)

## 🎉 **CONCLUSION**

Following this implementation guide will give you a production-ready Palantir-inspired UI that:

- ✅ **Looks and feels like enterprise software**
- ✅ **Handles high data density gracefully**
- ✅ **Provides excellent user experience**
- ✅ **Meets accessibility standards**
- ✅ **Scales to any screen size**
- ✅ **Integrates seamlessly with your backend**

**Your Mini-Palantir platform is ready to compete with the best!** 🚀✨

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as d3 from 'd3';
import { Card, Button, Space, Tooltip, Slider, Switch, Select } from 'antd';
import { 
  ZoomInOutlined, 
  ZoomOutOutlined, 
  ReloadOutlined, 
  SettingOutlined,
  NodeIndexOutlined,
  LinkOutlined,
  EyeOutlined,
  EditOutlined
} from '@ant-design/icons';

const { Option } = Select;

const InteractiveD3Graph = ({ 
  data, 
  onNodeClick, 
  onNodeDoubleClick, 
  onLinkClick,
  onNodeDrag,
  selectedNodes = [],
  selectedLinks = [],
  width = 800,
  height = 600,
  enableZoom = true,
  enableDrag = true,
  enableSelection = true,
  nodeTypes = {},
  linkTypes = {},
  onGraphChange
}) => {
  const svgRef = useRef(null);
  const containerRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selectedNode, setSelectedNode] = useState(null);
  const [selectedLink, setSelectedLink] = useState(null);
  const [graphSettings, setGraphSettings] = useState({
    nodeSize: 20,
    linkWidth: 2,
    showLabels: true,
    showWeights: false,
    layout: 'force',
    charge: -300,
    linkDistance: 100
  });

  // Initialize D3 graph
  useEffect(() => {
    if (!data || !svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const container = d3.select(containerRef.current);
    const containerRect = container.node().getBoundingClientRect();
    const actualWidth = containerRect.width || width;
    const actualHeight = containerRect.height || height;

    // Set up zoom behavior
    const zoomBehavior = d3.zoom()
      .scaleExtent([0.1, 10])
      .on("zoom", (event) => {
        if (enableZoom) {
          const { transform } = event;
          setZoom(transform.k);
          setPan({ x: transform.x, y: transform.y });
          
          g.attr("transform", transform);
        }
      });

    svg.call(zoomBehavior);

    // Create main group
    const g = svg.append("g");

    // Set up force simulation
    const simulation = d3.forceSimulation(data.nodes)
      .force("link", d3.forceLink(data.links)
        .id(d => d.id)
        .distance(graphSettings.linkDistance)
        .strength(0.1)
      )
      .force("charge", d3.forceManyBody().strength(graphSettings.charge))
      .force("center", d3.forceCenter(actualWidth / 2, actualHeight / 2))
      .force("collision", d3.forceCollide().radius(d => getNodeRadius(d) + 5));

    // Create links
    const link = g.append("g")
      .attr("class", "links")
      .selectAll("line")
      .data(data.links)
      .enter().append("line")
      .attr("stroke", d => getLinkColor(d))
      .attr("stroke-width", d => getLinkWidth(d))
      .attr("stroke-opacity", 0.6)
      .attr("marker-end", "url(#arrowhead)")
      .style("cursor", "pointer")
      .on("click", (event, d) => {
        event.stopPropagation();
        setSelectedLink(d);
        onLinkClick && onLinkClick(d);
      })
      .on("mouseover", function(event, d) {
        d3.select(this)
          .attr("stroke-width", getLinkWidth(d) * 2)
          .attr("stroke-opacity", 1);
      })
      .on("mouseout", function(event, d) {
        d3.select(this)
          .attr("stroke-width", getLinkWidth(d))
          .attr("stroke-opacity", 0.6);
      });

    // Create link labels
    const linkLabel = g.append("g")
      .attr("class", "link-labels")
      .selectAll("text")
      .data(data.links)
      .enter().append("text")
      .attr("class", "link-label")
      .attr("text-anchor", "middle")
      .attr("dy", -5)
      .style("font-size", "10px")
      .style("fill", "#666")
      .style("pointer-events", "none")
      .text(d => graphSettings.showWeights ? d.weight || d.value : "");

    // Create nodes
    const node = g.append("g")
      .attr("class", "nodes")
      .selectAll("g")
      .data(data.nodes)
      .enter().append("g")
      .attr("class", "node")
      .style("cursor", "pointer")
      .call(d3.drag()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended)
      )
      .on("click", (event, d) => {
        event.stopPropagation();
        setSelectedNode(d);
        onNodeClick && onNodeClick(d);
      })
      .on("dblclick", (event, d) => {
        event.stopPropagation();
        onNodeDoubleClick && onNodeDoubleClick(d);
      })
      .on("mouseover", function(event, d) {
        // Highlight connected nodes
        const connectedNodes = new Set();
        data.links.forEach(link => {
          if (link.source.id === d.id || link.target.id === d.id) {
            connectedNodes.add(link.source.id);
            connectedNodes.add(link.target.id);
          }
        });

        node.style("opacity", n => connectedNodes.has(n.id) ? 1 : 0.3);
        link.style("opacity", l => 
          l.source.id === d.id || l.target.id === d.id ? 1 : 0.1
        );
      })
      .on("mouseout", function(event, d) {
        node.style("opacity", 1);
        link.style("opacity", 0.6);
      });

    // Add node circles
    node.append("circle")
      .attr("r", d => getNodeRadius(d))
      .attr("fill", d => getNodeColor(d))
      .attr("stroke", d => isNodeSelected(d) ? "#1890ff" : "#fff")
      .attr("stroke-width", d => isNodeSelected(d) ? 3 : 1);

    // Add node labels
    node.append("text")
      .attr("class", "node-label")
      .attr("text-anchor", "middle")
      .attr("dy", d => getNodeRadius(d) + 15)
      .style("font-size", "12px")
      .style("font-weight", "bold")
      .style("fill", "#333")
      .style("pointer-events", "none")
      .text(d => graphSettings.showLabels ? d.name || d.id : "");

    // Add node type indicators
    node.append("text")
      .attr("class", "node-type")
      .attr("text-anchor", "middle")
      .attr("dy", d => getNodeRadius(d) - 5)
      .style("font-size", "10px")
      .style("fill", "#666")
      .style("pointer-events", "none")
      .text(d => d.type ? d.type.charAt(0).toUpperCase() : "");

    // Add arrowhead marker
    svg.append("defs").append("marker")
      .attr("id", "arrowhead")
      .attr("viewBox", "0 -5 10 10")
      .attr("refX", 15)
      .attr("refY", 0)
      .attr("markerWidth", 6)
      .attr("markerHeight", 6)
      .attr("orient", "auto")
      .append("path")
      .attr("d", "M0,-5L10,0L0,5")
      .attr("fill", "#999");

    // Update positions on simulation tick
    simulation.on("tick", () => {
      link
        .attr("x1", d => d.source.x)
        .attr("y1", d => d.source.y)
        .attr("x2", d => d.target.x)
        .attr("y2", d => d.target.y);

      linkLabel
        .attr("x", d => (d.source.x + d.target.x) / 2)
        .attr("y", d => (d.source.y + d.target.y) / 2);

      node
        .attr("transform", d => `translate(${d.x},${d.y})`);
    });

    // Drag functions
    function dragstarted(event, d) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    }

    function dragged(event, d) {
      if (enableDrag) {
        d.fx = event.x;
        d.fy = event.y;
        onNodeDrag && onNodeDrag(d, { x: event.x, y: event.y });
      }
    }

    function dragended(event, d) {
      if (!event.active) simulation.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    }

    // Helper functions
    function getNodeRadius(d) {
      const baseRadius = graphSettings.nodeSize;
      const typeRadius = nodeTypes[d.type]?.radius || baseRadius;
      const sizeMultiplier = d.size || 1;
      return typeRadius * sizeMultiplier;
    }

    function getNodeColor(d) {
      if (isNodeSelected(d)) return "#1890ff";
      return nodeTypes[d.type]?.color || getDefaultNodeColor(d);
    }

    function getDefaultNodeColor(d) {
      const colors = {
        patient: "#52c41a",
        claim: "#1890ff",
        device: "#faad14",
        alert: "#ff4d4f",
        workflow: "#722ed1",
        model: "#13c2c2"
      };
      return colors[d.type] || "#d9d9d9";
    }

    function getLinkColor(d) {
      return linkTypes[d.type]?.color || "#999";
    }

    function getLinkWidth(d) {
      const baseWidth = graphSettings.linkWidth;
      const typeWidth = linkTypes[d.type]?.width || baseWidth;
      const weightMultiplier = d.weight || 1;
      return typeWidth * weightMultiplier;
    }

    function isNodeSelected(d) {
      return selectedNodes.some(n => n.id === d.id);
    }

    // Cleanup
    return () => {
      simulation.stop();
    };

  }, [data, selectedNodes, selectedLinks, graphSettings, enableZoom, enableDrag]);

  // Update simulation when settings change
  useEffect(() => {
    if (svgRef.current) {
      const simulation = d3.select(svgRef.current).datum().simulation;
      if (simulation) {
        simulation
          .force("charge", d3.forceManyBody().strength(graphSettings.charge))
          .force("link", d3.forceLink(data.links)
            .id(d => d.id)
            .distance(graphSettings.linkDistance)
          )
          .alpha(0.3)
          .restart();
      }
    }
  }, [graphSettings]);

  const handleZoomIn = () => {
    const svg = d3.select(svgRef.current);
    svg.transition().call(
      d3.zoom().transform,
      d3.zoomTransform(svg.node()).scale(zoom * 1.5)
    );
  };

  const handleZoomOut = () => {
    const svg = d3.select(svgRef.current);
    svg.transition().call(
      d3.zoom().transform,
      d3.zoomTransform(svg.node()).scale(zoom * 0.75)
    );
  };

  const handleReset = () => {
    const svg = d3.select(svgRef.current);
    svg.transition().call(
      d3.zoom().transform,
      d3.zoomIdentity
    );
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleSettingsChange = (key, value) => {
    const newSettings = { ...graphSettings, [key]: value };
    setGraphSettings(newSettings);
    onGraphChange && onGraphChange(newSettings);
  };

  return (
    <div className="interactive-d3-graph" style={{ position: 'relative' }}>
      {/* Graph Controls */}
      <div className="graph-controls" style={{ 
        position: 'absolute', 
        top: 10, 
        right: 10, 
        zIndex: 10,
        background: 'rgba(255, 255, 255, 0.9)',
        padding: '8px',
        borderRadius: '6px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <Space direction="vertical" size="small">
          <Space>
            <Button 
              size="small" 
              icon={<ZoomInOutlined />}
              onClick={handleZoomIn}
            />
            <Button 
              size="small" 
              icon={<ZoomOutOutlined />}
              onClick={handleZoomOut}
            />
            <Button 
              size="small" 
              icon={<ReloadOutlined />}
              onClick={handleReset}
            />
          </Space>
          
          <div>
            <label style={{ fontSize: '12px', display: 'block' }}>Node Size</label>
            <Slider
              min={10}
              max={50}
              value={graphSettings.nodeSize}
              onChange={(value) => handleSettingsChange('nodeSize', value)}
              style={{ width: 100 }}
            />
          </div>
          
          <div>
            <label style={{ fontSize: '12px', display: 'block' }}>Link Distance</label>
            <Slider
              min={50}
              max={200}
              value={graphSettings.linkDistance}
              onChange={(value) => handleSettingsChange('linkDistance', value)}
              style={{ width: 100 }}
            />
          </div>
          
          <div>
            <label style={{ fontSize: '12px', display: 'block' }}>Charge Strength</label>
            <Slider
              min={-1000}
              max={0}
              value={graphSettings.charge}
              onChange={(value) => handleSettingsChange('charge', value)}
              style={{ width: 100 }}
            />
          </div>
          
          <Space direction="vertical" size="small">
            <Switch
              size="small"
              checked={graphSettings.showLabels}
              onChange={(checked) => handleSettingsChange('showLabels', checked)}
            />
            <span style={{ fontSize: '10px' }}>Show Labels</span>
          </Space>
          
          <Space direction="vertical" size="small">
            <Switch
              size="small"
              checked={graphSettings.showWeights}
              onChange={(checked) => handleSettingsChange('showWeights', checked)}
            />
            <span style={{ fontSize: '10px' }}>Show Weights</span>
          </Space>
        </Space>
      </div>

      {/* Graph Container */}
      <div 
        ref={containerRef}
        style={{ 
          width: '100%', 
          height: height,
          border: '1px solid #d9d9d9',
          borderRadius: '6px',
          overflow: 'hidden'
        }}
      >
        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          style={{ background: '#fafafa' }}
        />
      </div>

      {/* Graph Info */}
      <div className="graph-info" style={{ 
        position: 'absolute', 
        bottom: 10, 
        left: 10, 
        background: 'rgba(255, 255, 255, 0.9)',
        padding: '8px 12px',
        borderRadius: '6px',
        fontSize: '12px',
        color: '#666'
      }}>
        <Space>
          <span>Nodes: {data?.nodes?.length || 0}</span>
          <span>Links: {data?.links?.length || 0}</span>
          <span>Zoom: {(zoom * 100).toFixed(0)}%</span>
        </Space>
      </div>

      {/* Selection Info */}
      {(selectedNode || selectedLink) && (
        <Card 
          size="small" 
          title={selectedNode ? 'Selected Node' : 'Selected Link'}
          style={{ 
            position: 'absolute', 
            top: 10, 
            left: 10, 
            zIndex: 10,
            maxWidth: 300
          }}
        >
          {selectedNode && (
            <div>
              <p><strong>ID:</strong> {selectedNode.id}</p>
              <p><strong>Type:</strong> {selectedNode.type}</p>
              <p><strong>Name:</strong> {selectedNode.name || 'N/A'}</p>
              <p><strong>Status:</strong> {selectedNode.status || 'N/A'}</p>
              <Space style={{ marginTop: 8 }}>
                <Button size="small" icon={<EyeOutlined />}>
                  View
                </Button>
                <Button size="small" icon={<EditOutlined />}>
                  Edit
                </Button>
              </Space>
            </div>
          )}
          
          {selectedLink && (
            <div>
              <p><strong>Source:</strong> {selectedLink.source?.id || selectedLink.source}</p>
              <p><strong>Target:</strong> {selectedLink.target?.id || selectedLink.target}</p>
              <p><strong>Type:</strong> {selectedLink.type || 'N/A'}</p>
              <p><strong>Weight:</strong> {selectedLink.weight || selectedLink.value || 'N/A'}</p>
            </div>
          )}
        </Card>
      )}
    </div>
  );
};

export default InteractiveD3Graph;

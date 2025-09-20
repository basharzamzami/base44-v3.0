import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

const D3Graph = ({ data, onNodeClick, selectedNode }) => {
  const svgRef = useRef();
  const containerRef = useRef();

  useEffect(() => {
    if (!data || !data.entities) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const container = d3.select(containerRef.current);
    const width = container.node().offsetWidth;
    const height = container.node().offsetHeight;

    // Set up SVG
    svg.attr("width", width).attr("height", height);

    // Create force simulation
    const simulation = d3.forceSimulation(data.entities)
      .force("link", d3.forceLink(data.relationships || []).id(d => d.id).distance(100))
      .force("charge", d3.forceManyBody().strength(-300))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collision", d3.forceCollide().radius(50));

    // Create links
    const link = svg.append("g")
      .selectAll("line")
      .data(data.relationships || [])
      .enter().append("line")
      .attr("stroke", "#999")
      .attr("stroke-opacity", 0.6)
      .attr("stroke-width", 2)
      .attr("stroke-dasharray", "5,5");

    // Create link labels
    const linkLabel = svg.append("g")
      .selectAll("text")
      .data(data.relationships || [])
      .enter().append("text")
      .attr("font-size", "12px")
      .attr("fill", "#666")
      .text(d => d.type)
      .attr("text-anchor", "middle");

    // Create nodes
    const node = svg.append("g")
      .selectAll("g")
      .data(data.entities)
      .enter().append("g")
      .attr("class", "node")
      .style("cursor", "pointer")
      .on("click", (event, d) => {
        onNodeClick(d);
      });

    // Add circles for nodes
    node.append("circle")
      .attr("r", 30)
      .attr("fill", d => {
        if (selectedNode && selectedNode.id === d.id) return "#1890ff";
        return d.type === 'entity' ? "#52c41a" : "#faad14";
      })
      .attr("stroke", d => selectedNode && selectedNode.id === d.id ? "#1890ff" : "#fff")
      .attr("stroke-width", d => selectedNode && selectedNode.id === d.id ? 3 : 2);

    // Add node labels
    node.append("text")
      .attr("text-anchor", "middle")
      .attr("dy", "0.35em")
      .attr("font-size", "12px")
      .attr("font-weight", "bold")
      .attr("fill", "#fff")
      .text(d => d.name);

    // Add node type indicators
    node.append("text")
      .attr("text-anchor", "middle")
      .attr("dy", "1.5em")
      .attr("font-size", "10px")
      .attr("fill", "#666")
      .text(d => d.type);

    // Add source mapping indicators
    node.append("circle")
      .attr("r", 8)
      .attr("cx", 20)
      .attr("cy", -20)
      .attr("fill", "#ff4d4f")
      .attr("opacity", 0.8);

    node.append("text")
      .attr("x", 20)
      .attr("y", -15)
      .attr("text-anchor", "middle")
      .attr("font-size", "10px")
      .attr("fill", "#fff")
      .text(d => d.sourceMappings?.length || 0);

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

    // Add zoom behavior
    const zoom = d3.zoom()
      .scaleExtent([0.1, 4])
      .on("zoom", (event) => {
        svg.selectAll("g").attr("transform", event.transform);
      });

    svg.call(zoom);

    // Cleanup
    return () => {
      simulation.stop();
    };
  }, [data, selectedNode, onNodeClick]);

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%' }}>
      <svg ref={svgRef} style={{ width: '100%', height: '100%' }} />
    </div>
  );
};

export default D3Graph;

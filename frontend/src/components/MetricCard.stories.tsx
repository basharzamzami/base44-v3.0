import React from 'react';
import { MetricCard } from './MetricCard';

export default {
  title: 'Components/MetricCard',
  component: MetricCard,
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    label: { control: 'text' },
    value: { control: 'text' },
    delta: { control: 'text' },
    color: { control: 'color' },
    unit: { control: 'text' },
    trend: { control: 'select', options: ['up', 'down', 'stable'] },
  },
};

const Template = (args) => <MetricCard {...args} />;

export const Default = Template.bind({});
Default.args = {
  label: 'Delayed Shipments',
  value: 12,
  delta: '+3',
  trend: 'up',
};

export const Green = Template.bind({});
Green.args = {
  label: 'Capacity',
  value: '84%',
  color: 'var(--accent)',
  delta: '+5%',
  trend: 'up',
};

export const Warning = Template.bind({});
Warning.args = {
  label: 'Active Alerts',
  value: 7,
  delta: '-2',
  trend: 'down',
  color: 'var(--warning)',
  threshold: { warning: 5, danger: 10 },
};

export const Danger = Template.bind({});
Danger.args = {
  label: 'System Errors',
  value: 23,
  delta: '+15',
  trend: 'up',
  color: 'var(--danger)',
  threshold: { warning: 10, danger: 20 },
};

export const WithUnit = Template.bind({});
WithUnit.args = {
  label: 'Revenue Recovery',
  value: '$2.4M',
  delta: '+12%',
  trend: 'up',
  color: 'var(--accent)',
};

export const Clickable = Template.bind({});
Clickable.args = {
  label: 'Clickable Metric',
  value: 42,
  delta: '+8',
  trend: 'up',
  onClick: () => alert('Metric clicked!'),
};

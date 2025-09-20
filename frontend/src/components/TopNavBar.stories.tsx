import React from 'react';
import { TopNavBar } from './TopNavBar';

export default {
  title: 'Components/TopNavBar',
  component: TopNavBar,
  parameters: {
    layout: 'fullscreen',
  },
  argTypes: {
    workspaceName: { control: 'text' },
    user: { control: 'object' },
    notificationsCount: { control: 'number' },
    quickSearchEnabled: { control: 'boolean' },
  },
};

const Template = (args) => <TopNavBar {...args} />;

export const Default = Template.bind({});
Default.args = {
  workspaceName: 'Ops HQ',
  user: { name: 'Alex Kim' },
  notificationsCount: 3,
  quickSearchEnabled: true,
};

export const NoNotifications = Template.bind({});
NoNotifications.args = {
  workspaceName: 'Healthcare System',
  user: { name: 'Sarah Chen' },
  notificationsCount: 0,
  quickSearchEnabled: true,
};

export const NoSearch = Template.bind({});
NoSearch.args = {
  workspaceName: 'Manufacturing Plant',
  user: { name: 'Mike Johnson' },
  notificationsCount: 7,
  quickSearchEnabled: false,
};

export const WithAvatar = Template.bind({});
WithAvatar.args = {
  workspaceName: 'Logistics Center',
  user: { 
    name: 'Emma Wilson',
    avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=100&h=100&fit=crop&crop=face'
  },
  notificationsCount: 12,
  quickSearchEnabled: true,
};

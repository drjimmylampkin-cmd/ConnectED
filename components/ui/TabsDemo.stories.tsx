import type { Meta, StoryObj } from '@storybook/react';
import * as Tabs from '@radix-ui/react-tabs';

function TabsDemo() {
  return (
    <Tabs.Root defaultValue="overview" className="w-96">
      <Tabs.List aria-label="Record sections" className="flex gap-2 rounded-lg border p-1" style={{ borderColor: 'var(--t-border)' }}>
        <Tabs.Trigger value="overview" className="rounded px-3 py-2 text-sm">Overview</Tabs.Trigger>
        <Tabs.Trigger value="activity" className="rounded px-3 py-2 text-sm">Activity</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="overview" className="mt-3 text-sm">API-backed overview content.</Tabs.Content>
      <Tabs.Content value="activity" className="mt-3 text-sm">Recent persisted activity.</Tabs.Content>
    </Tabs.Root>
  );
}

const meta = { title: 'UI/Tabs', component: TabsDemo } satisfies Meta<typeof TabsDemo>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};

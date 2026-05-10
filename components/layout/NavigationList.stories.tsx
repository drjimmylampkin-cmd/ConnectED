import type { Meta, StoryObj } from '@storybook/react';
import Link from 'next/link';

function NavigationList() {
  return (
    <nav aria-label="Story navigation" className="w-64 rounded-xl border p-3" style={{ borderColor: 'var(--t-border)' }}>
      <Link className="block rounded px-3 py-2" href="/student">Student dashboard</Link>
      <Link className="block rounded px-3 py-2" href="/courses">Courses</Link>
      <Link className="block rounded px-3 py-2" href="/messages">Messages</Link>
    </nav>
  );
}

const meta = { title: 'Layout/NavigationList', component: NavigationList } satisfies Meta<typeof NavigationList>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};

import type { Meta, StoryObj } from '@storybook/react';
import { Card, CardHeader, CardContent } from './Card';

const meta: Meta<typeof Card> = {
  title: 'UI/Card',
  component: Card,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Card>;

export const Default: Story = {
  render: () => (
    <Card style={{ width: 320 }}>
      <CardHeader>
        <h3 style={{ fontWeight: 600, fontSize: 14 }}>Card Title</h3>
      </CardHeader>
      <CardContent>
        <p style={{ fontSize: 14, color: '#6b7280' }}>This is card content with some information inside.</p>
      </CardContent>
    </Card>
  ),
};

export const Simple: Story = {
  render: () => (
    <Card className="p-5" style={{ width: 320 }}>
      <p style={{ fontSize: 14 }}>Simple card without header/content sections.</p>
    </Card>
  ),
};

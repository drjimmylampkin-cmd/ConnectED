import type { Meta, StoryObj } from '@storybook/react';
import { ProgressBar } from './ProgressBar';

const meta: Meta<typeof ProgressBar> = {
  title: 'UI/ProgressBar',
  component: ProgressBar,
  tags: ['autodocs'],
  decorators: [(Story) => <div style={{ width: 300 }}><Story /></div>],
};

export default meta;
type Story = StoryObj<typeof ProgressBar>;

export const Default: Story = { args: { value: 65, label: 'Progress' } };
export const HighProgress: Story = { args: { value: 90, label: 'Mastery', color: '#16a34a' } };
export const LowProgress: Story = { args: { value: 25, label: 'Completion', color: '#dc2626' } };
export const CustomMax: Story = { args: { value: 150, max: 200, label: 'Score', color: '#003087' } };

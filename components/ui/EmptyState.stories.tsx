import type { Meta, StoryObj } from '@storybook/react';
import { EmptyState } from './EmptyState';

const meta = { title: 'UI/EmptyState', component: EmptyState } satisfies Meta<typeof EmptyState>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = { args: { title: 'No records found', description: 'There are no persisted records for this view yet.' } };
export const Error: Story = { args: { title: 'Unable to load data', description: 'The API returned an error.', icon: 'alert' } };
export const Unauthorized: Story = { args: { title: 'Unauthorized', description: 'Sign in with an account that has access.', icon: 'lock' } };

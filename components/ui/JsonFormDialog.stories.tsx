import type { Meta, StoryObj } from '@storybook/react';
import { JsonFormDialog } from './JsonFormDialog';

const meta = { title: 'UI/JsonFormDialog', component: JsonFormDialog } satisfies Meta<typeof JsonFormDialog>;
export default meta;
type Story = StoryObj<typeof meta>;

export const CreateRecord: Story = {
  args: {
    open: true,
    onOpenChange: () => {},
    title: 'Create record',
    description: 'Submit JSON validated by server-side Zod schemas.',
    initialValue: { title: 'Discussion title', body: 'Prompt' },
    onSubmit: async () => {},
  },
};

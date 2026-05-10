import type { Meta, StoryObj } from '@storybook/react';
import { DataTable } from './DataTable';

const meta = { title: 'UI/DataTable', component: DataTable, parameters: { a11y: { test: 'todo' } } } satisfies Meta<typeof DataTable>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Records: Story = {
  args: {
    rows: [
      { id: 'course-1', title: 'Algebra I', subject: 'Math', isPublished: true },
      { id: 'course-2', title: 'Biology', subject: 'Science', isPublished: false },
    ],
  },
};

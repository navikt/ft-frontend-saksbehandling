import preview from '../../../internal/storybook/.storybook/preview';
import { AssessedBy } from './AssessedBy';

const meta = preview.meta({
  component: AssessedBy,
});

export const Default = meta.story({
  args: {
    ident: 'navn',
    date: '2023-01-01',
  },
});

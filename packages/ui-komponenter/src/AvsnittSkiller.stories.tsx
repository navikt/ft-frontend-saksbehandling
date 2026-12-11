import preview from '../../internal/storybook/.storybook/preview';
import { AvsnittSkiller } from './AvsnittSkiller';

const meta = preview.meta({
  component: AvsnittSkiller,
  render: () => (
    <div>
      Dette er en tekst
      <AvsnittSkiller />
      Dette er en tekst
    </div>
  ),
});

export const Default = meta.story();

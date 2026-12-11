import preview from '../../internal/storybook/.storybook/preview';
import { EditedIcon } from './EditedIcon';

const meta = preview.meta({});

export const Default = meta.story(() => (
  <div>
    Dette er en tekst
    <EditedIcon />
  </div>
));

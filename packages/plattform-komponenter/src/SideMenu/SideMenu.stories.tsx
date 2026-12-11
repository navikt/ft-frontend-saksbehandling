import { useState } from 'react';

import { ExclamationmarkTriangleFillIcon } from '@navikt/aksel-icons';

import { createIntl } from '@navikt/ft-utils';

import preview from '../../../internal/storybook/.storybook/preview';
import { SideMenu } from './SideMenu';

import messages from '../../i18n/nb_NO.json';

const intl = createIntl(messages);

const meta = preview.meta({
  component: SideMenu,
  render: ({ heading, links, onClick }) => {
    const [currentIndex, setCurrentIndex] = useState(links.findIndex(({ active }) => active) ?? 0);
    const handleOnClick = (index: number): void => {
      setCurrentIndex(index);
      onClick(index);
    };

    const linksWithActiveState = links.map((link, index) => ({
      ...link,
      active: currentIndex === index,
    }));
    return <SideMenu heading={heading} links={linksWithActiveState} onClick={handleOnClick} />;
  },
});

export const Default = meta.story({
  args: {
    heading: 'Fakta om',
    links: [
      {
        label: 'Saken',
      },
      {
        label: 'Medlemskap',
      },
      {
        icon: (
          <ExclamationmarkTriangleFillIcon
            fontSize="1rem"
            color={'var(--ax-text-warning-decoration)'}
            title={intl.formatMessage({ id: 'SideMenu.TilVurdering' })}
          />
        ),
        label: 'Opptjening',
        active: true,
      },
      {
        label: 'Arbeid og inntekt',
      },
    ],
    onClick: () => null,
  },
});

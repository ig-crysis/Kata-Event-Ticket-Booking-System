import { render, screen } from '@testing-library/react';

import { App } from './App';

it('shows the name of the site', () => {
  render(<App />);

  expect(screen.getByRole('heading', { name: 'Tearline' })).toBeInTheDocument();
});

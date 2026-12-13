import { render, screen } from '@testing-library/react';

import { Input, Select, Textarea } from './Field';

describe('Input', () => {
  it('is found by its label', () => {
    render(<Input label="Email" type="email" />);

    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email');
    expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-invalid');
  });

  it('describes the field with its hint and its error', () => {
    render(<Input label="Password" hint="At least 8 characters" error="Password is too short" />);

    const input = screen.getByLabelText('Password');
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription('At least 8 characters Password is too short');
  });

  it('gives each field its own id, also with equal labels', () => {
    render(
      <>
        <Input label="Price" />
        <Input label="Price" />
      </>,
    );

    const [first, second] = screen.getAllByLabelText('Price');
    expect(first?.id).not.toBe(second?.id);
  });

  it('names its error for the UI tests', () => {
    render(<Input label="Email" data-testid="login-email" error="Email is required" />);

    expect(screen.getByTestId('login-email')).toHaveRole('textbox');
    expect(screen.getByTestId('login-email-error')).toHaveTextContent('Email is required');
  });
});

describe('Select', () => {
  it('has a label, options and an error like an input', () => {
    render(
      <Select label="Category" error="Choose a category">
        <option value="CONCERT">Concert</option>
      </Select>,
    );

    const select = screen.getByRole('combobox', { name: 'Category' });
    expect(select).toBeInvalid();
    expect(select).toHaveAccessibleDescription('Choose a category');
    expect(screen.getByRole('option', { name: 'Concert' })).toBeInTheDocument();
  });
});

describe('Textarea', () => {
  it('has a label, a hint and an error like an input', () => {
    render(
      <Textarea
        label="Description"
        hint="What visitors should know"
        error="Description is too long"
        data-testid="description"
        defaultValue={'An evening\nof live jazz'}
      />,
    );

    const textarea = screen.getByRole('textbox', { name: 'Description' });
    expect(textarea).toHaveValue('An evening\nof live jazz');
    expect(textarea).toBeInvalid();
    expect(textarea).toHaveAccessibleDescription(
      'What visitors should know Description is too long',
    );
    expect(screen.getByTestId('description-error')).toHaveTextContent('Description is too long');
  });
});

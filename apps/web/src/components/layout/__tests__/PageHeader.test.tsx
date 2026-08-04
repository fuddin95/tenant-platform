import React from 'react';
import { render, screen } from '@testing-library/react';
import { PageHeader } from '../PageHeader';

describe('PageHeader', () => {
  it('renders the title', () => {
    render(<PageHeader title="Your vault" />);
    expect(screen.getByRole('heading', { name: 'Your vault' })).toBeInTheDocument();
  });

  it('renders the description when provided', () => {
    render(<PageHeader title="Your vault" description="Living documents you control." />);
    expect(screen.getByText('Living documents you control.')).toBeInTheDocument();
  });

  it('omits the description when not provided', () => {
    render(<PageHeader title="Your vault" />);
    expect(screen.queryByText(/./, { selector: 'p' })).not.toBeInTheDocument();
  });

  it('renders actions when provided', () => {
    render(<PageHeader title="Your vault" actions={<button type="button">Add document</button>} />);
    expect(screen.getByRole('button', { name: 'Add document' })).toBeInTheDocument();
  });

  it('omits the actions wrapper when not provided', () => {
    const { container } = render(<PageHeader title="Your vault" />);
    expect(container.querySelector('.main-head-actions')).toBeNull();
  });
});

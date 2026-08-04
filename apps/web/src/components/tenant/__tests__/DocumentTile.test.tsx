import React from 'react';
import { render, screen } from '@testing-library/react';
import { DocumentTile } from '../DocumentTile';

describe('DocumentTile', () => {
  it('renders with all provided props', () => {
    render(
      <DocumentTile
        typeLabel="Government ID"
        fileName="passport.pdf"
        uploadedAtLabel="Uploaded Apr 22, 2026"
      />
    );

    expect(screen.getByText('Government ID')).toBeInTheDocument();
    expect(screen.getByText(/GOVERNMENT ID/)).toBeInTheDocument();
    expect(screen.getByText(/passport\.pdf/)).toBeInTheDocument();
    expect(screen.getByText(/Uploaded Apr 22, 2026/)).toBeInTheDocument();
  });

  it('shows an "Uploaded" pill — never a verification claim', () => {
    render(
      <DocumentTile
        typeLabel="Proof of Income"
        fileName="paystub.pdf"
        uploadedAtLabel="Uploaded Apr 20, 2026"
      />
    );

    expect(screen.getByText('Uploaded')).toBeInTheDocument();
  });

  // Constitution Rules 5 + 9: nothing in the schema can produce a "verified"
  // claim for a document (no verification provider, no verified/source
  // columns). This tile must never assert one, for any document.
  it('never renders a "Verified" claim or a source attribution', () => {
    render(
      <DocumentTile
        typeLabel="Credit Report"
        fileName="credit.pdf"
        uploadedAtLabel="Uploaded Apr 23, 2026"
      />
    );

    expect(screen.queryByText(/Verified/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Stripe Identity|Plaid|Equifax/)).not.toBeInTheDocument();
  });

  it('displays metadata correctly formatted', () => {
    render(
      <DocumentTile
        typeLabel="Reference Contact"
        fileName="reference-letter.pdf"
        uploadedAtLabel="Uploaded Apr 18, 2026"
      />
    );

    expect(
      screen.getByText(/reference-letter\.pdf · Uploaded Apr 18, 2026/)
    ).toBeInTheDocument();
  });
});

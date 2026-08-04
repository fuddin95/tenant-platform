import React from 'react';
import { render, screen } from '@testing-library/react';
import { HeroView } from '../HeroView';
import { TrustGapView } from '../TrustGapView';
import { StepsView } from '../StepsView';
import { PrinciplesView } from '../PrinciplesView';
import { CTAView } from '../CTAView';

describe('landing views', () => {
  it('HeroView links "Create your vault" to sign in and anchors "See how it works" to the steps section', () => {
    render(<HeroView />);
    expect(screen.getByRole('link', { name: /create your vault/i })).toHaveAttribute('href', '/auth/signin');
    expect(screen.getByRole('link', { name: /see how it works/i })).toHaveAttribute('href', '#how-it-works');
  });

  it('StepsView exposes the #how-it-works anchor target the top nav links to', () => {
    const { container } = render(<StepsView />);
    expect(container.querySelector('#how-it-works')).not.toBeNull();
  });

  it('PrinciplesView exposes the #principles anchor target the top nav links to', () => {
    const { container } = render(<PrinciplesView />);
    expect(container.querySelector('#principles')).not.toBeNull();
  });

  it('CTAView links to sign in', () => {
    render(<CTAView />);
    expect(screen.getByRole('link', { name: /get early access/i })).toHaveAttribute('href', '/auth/signin');
  });

  it('TrustGapView lists the same number of pain points and benefits', () => {
    render(<TrustGapView />);
    // Every bullet renders inside the two `.split-list`s as an <li>.
    expect(screen.getAllByRole('listitem')).toHaveLength(8);
  });

  /**
   * Regression guard for the scope cut described in CLAUDE.md's "What Is
   * NOT in MVP": the source design markets government-ID verification,
   * selfie liveness matching, and third-party identity/credit checks. None
   * of that is built. If any of these phrases show back up in the landing
   * copy, the platform is making a claim it can't honour.
   */
  it('never claims identity verification, liveness checks, or third-party checks that are out of MVP scope', () => {
    const views = [<HeroView key="h" />, <TrustGapView key="t" />, <StepsView key="s" />, <PrinciplesView key="p" />, <CTAView key="c" />];
    const { container } = render(<>{views}</>);
    const text = container.textContent ?? '';

    const bannedPhrases = [
      'Stripe Identity',
      'selfie',
      'liveness',
      'Plaid',
      'Equifax',
      'government id confirmed',
      'credit score',
      'lease signed',
    ];

    for (const phrase of bannedPhrases) {
      expect(text.toLowerCase()).not.toContain(phrase.toLowerCase());
    }
  });
});

/// <reference types="@testing-library/jest-dom/vitest" />
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ApprovalActions, BasisPanel, DifferentialChart, DraftBanner, RegulatoryGate, RouteScoreTable, withRemainder } from '../index';

describe('DraftBanner', () => {
  it('states that clinician review is required and cannot be dismissed', () => {
    render(<DraftBanner meta="generated 09:41" />);
    expect(screen.getByRole('status')).toHaveTextContent('DRAFT — clinician review required');
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('ApprovalActions', () => {
  it('keeps approve disabled until the reviewer attests', () => {
    let approved = 0;
    render(<ApprovalActions onApprove={() => (approved += 1)} />);
    const approve = screen.getByRole('button', { name: /approve and sign/i });
    expect(approve).toBeDisabled();
    fireEvent.click(approve);
    expect(approved).toBe(0);
    fireEvent.click(screen.getByRole('checkbox', { name: /i have reviewed/i }));
    expect(approve).toBeEnabled();
    fireEvent.click(approve);
    expect(approved).toBe(1);
  });
});

describe('Differential remainder', () => {
  it('adds an explicit "Other" remainder that brings the total to 100%', () => {
    const { items, other } = withRemainder([
      { id: 'a', label: 'A', probability: 0.5, low: 0.4, high: 0.6 },
      { id: 'b', label: 'B', probability: 0.3, low: 0.2, high: 0.4 },
    ]);
    expect(items.reduce((s, i) => s + i.probability, 0) + other).toBeCloseTo(1);
    expect(other).toBeCloseTo(0.2);
  });

  it('never lets listed conditions claim 100%: keeps at least 5% unexplained', () => {
    const { items, other } = withRemainder([
      { id: 'a', label: 'A', probability: 0.8, low: 0.7, high: 0.9 },
      { id: 'b', label: 'B', probability: 0.4, low: 0.3, high: 0.5 },
    ]);
    expect(other).toBeCloseTo(0.05);
    expect(items.reduce((s, i) => s + i.probability, 0) + other).toBeCloseTo(1);
  });

  it('always renders the "Other / not listed" row', () => {
    render(<DifferentialChart items={[{ id: 'a', label: 'Iron deficiency', probability: 0.6, low: 0.5, high: 0.7 }]} />);
    expect(screen.getByText('Other / not listed')).toBeInTheDocument();
    expect(screen.getByText('40%')).toBeInTheDocument();
  });
});

describe('RouteScoreTable', () => {
  it('sorts routes by score and shows the number next to every bar', () => {
    render(
      <RouteScoreTable
        routes={[
          { id: 'low', name: 'Low route', detail: '', score: 0.3, tier: 2, flags: [] },
          { id: 'high', name: 'High route', detail: '', score: 0.9, tier: 1, flags: [] },
        ]}
      />,
    );
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[0]).toHaveTextContent('High route');
    expect(rows[0]).toHaveTextContent('0.90');
  });
});

describe('BasisPanel', () => {
  it('flags a recommendation that cites no sources', () => {
    render(<BasisPanel defaultOpen basis={{ inputs: 'x', logic: 'y', regulatory: 'z', evidence: [] }} />);
    expect(screen.getByText('No sources cited')).toBeInTheDocument();
  });
});

describe('RegulatoryGate', () => {
  it('hides device-candidate features in clinical mode only', () => {
    const { rerender } = render(
      <RegulatoryGate regulatoryClass="device_candidate" mode="clinical">
        <span>feature</span>
      </RegulatoryGate>,
    );
    expect(screen.queryByText('feature')).toBeNull();
    rerender(
      <RegulatoryGate regulatoryClass="device_candidate" mode="demo">
        <span>feature</span>
      </RegulatoryGate>,
    );
    expect(screen.getByText('feature')).toBeInTheDocument();
  });
});

describe('RegulatoryGate research-only', () => {
  it('hides research-only functions in clinical mode', () => {
    render(
      <RegulatoryGate regulatoryClass="research_only" mode="clinical">
        <span>research feature</span>
      </RegulatoryGate>,
    );
    expect(screen.queryByText('research feature')).toBeNull();
  });
});

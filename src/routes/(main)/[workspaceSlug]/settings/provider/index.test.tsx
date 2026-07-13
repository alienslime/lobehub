import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import WorkspaceProviderSetting from './index';

const isOwner = vi.hoisted(() => ({ value: true }));

vi.mock('@/business/client/hooks/useIsWorkspaceOwner', () => ({
  useIsWorkspaceOwner: () => isOwner.value,
}));

vi.mock('@/routes/(main)/settings/provider/(list)', async () => {
  const { useSettingsContext } = await import('@/routes/(main)/settings/_layout/ContextProvider');

  const ProviderList = () => {
    const { showOpenAIApiKey, showOpenAIProxyUrl } = useSettingsContext();

    return (
      <div data-testid="provider-context">
        {String(showOpenAIApiKey)}:{String(showOpenAIProxyUrl)}
      </div>
    );
  };

  return { default: ProviderList };
});

describe('WorkspaceProviderSetting', () => {
  it('provides settings context for the reused provider settings page', () => {
    isOwner.value = true;
    render(<WorkspaceProviderSetting />);

    expect(screen.getByTestId('provider-context')).toHaveTextContent('true:true');
  });

  it('renders forbidden screen for non-owners', () => {
    isOwner.value = false;
    render(<WorkspaceProviderSetting />);

    expect(screen.queryByTestId('provider-context')).toBeNull();
    expect(screen.getByText('403')).toBeInTheDocument();
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  hasInjectedWallet,
  connectWallet,
  getChainId,
  switchChain,
  onAccountsChanged,
  onChainChanged,
} from '../src/wallet/helpers';
import { GuildPassErrorCode } from '../src/errors/errorCodes';

describe('EIP-1193 Wallet Helpers', () => {
  beforeEach(() => {
    vi.stubGlobal('window', undefined);
  });

  describe('hasInjectedWallet', () => {
    it('should return false if window is undefined', () => {
      expect(hasInjectedWallet()).toBe(false);
    });

    it('should return false if window exists but no ethereum object', () => {
      vi.stubGlobal('window', {});
      expect(hasInjectedWallet()).toBe(false);
    });

    it('should return true if window.ethereum is present', () => {
      vi.stubGlobal('window', { ethereum: {} });
      expect(hasInjectedWallet()).toBe(true);
    });
  });

  describe('connectWallet', () => {
    it('should invoke eth_requestAccounts and return accounts', async () => {
      const mockProvider = {
        request: vi.fn().mockResolvedValue(['0x1234567890123456789012345678901234567890']),
      };
      const result = await connectWallet(mockProvider);
      expect(mockProvider.request).toHaveBeenCalledWith({ method: 'eth_requestAccounts' });
      expect(result).toEqual(['0x1234567890123456789012345678901234567890']);
    });
  });

  describe('getChainId', () => {
    it('should invoke eth_chainId and return chain ID hex', async () => {
      const mockProvider = {
        request: vi.fn().mockResolvedValue('0x1'),
      };
      const result = await getChainId(mockProvider);
      expect(mockProvider.request).toHaveBeenCalledWith({ method: 'eth_chainId' });
      expect(result).toBe('0x1');
    });
  });

  describe('switchChain', () => {
    it('should invoke wallet_switchEthereumChain with the correct params', async () => {
      const mockProvider = {
        request: vi.fn().mockResolvedValue(null),
      };
      await switchChain(mockProvider, '0x89'); // Polygon Mainnet hex
      expect(mockProvider.request).toHaveBeenCalledWith({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0x89' }],
      });
    });
  });

  describe('wallet event listeners', () => {
    it('should subscribe to accountsChanged and return an unsubscribe function', () => {
      const on = vi.fn();
      const removeListener = vi.fn();
      const provider = {
        request: vi.fn(),
        on,
        removeListener,
      };
      const callback = vi.fn();

      const unsubscribe = onAccountsChanged(provider, callback);
      const listener = on.mock.calls[0][1];
      listener(['0x1234567890123456789012345678901234567890']);
      unsubscribe();

      expect(on).toHaveBeenCalledWith('accountsChanged', expect.any(Function));
      expect(callback).toHaveBeenCalledWith(['0x1234567890123456789012345678901234567890']);
      expect(removeListener).toHaveBeenCalledWith('accountsChanged', listener);
    });

    it('should subscribe to chainChanged and return an unsubscribe function', () => {
      const on = vi.fn();
      const removeListener = vi.fn();
      const provider = {
        request: vi.fn(),
        on,
        removeListener,
      };
      const callback = vi.fn();

      const unsubscribe = onChainChanged(provider, callback);
      const listener = on.mock.calls[0][1];
      listener('0x89');
      unsubscribe();

      expect(on).toHaveBeenCalledWith('chainChanged', expect.any(Function));
      expect(callback).toHaveBeenCalledWith('0x89');
      expect(removeListener).toHaveBeenCalledWith('chainChanged', listener);
    });

    it('should throw a NOT_IMPLEMENTED error when wallet events are unsupported', () => {
      const provider = {
        request: vi.fn(),
      };

      expect(() => onAccountsChanged(provider, vi.fn())).toThrow(
        expect.objectContaining({ code: GuildPassErrorCode.NOT_IMPLEMENTED }),
      );
      expect(() => onChainChanged(provider, vi.fn())).toThrow(
        expect.objectContaining({ code: GuildPassErrorCode.NOT_IMPLEMENTED }),
      );
    });
  });
});

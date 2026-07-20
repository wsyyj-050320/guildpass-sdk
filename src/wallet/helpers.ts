import { GuildPassError } from '../errors/GuildPassError';
import { GuildPassErrorCode } from '../errors/errorCodes';

/**
 * Standard EIP-1193 Provider Interface
 * Represents an injected browser wallet (e.g., window.ethereum)
 */
export interface EIP1193Provider {
  request(args: { method: string; params?: any[] }): Promise<any>;
  on?(eventName: string, listener: (...args: any[]) => void): void;
  removeListener?(eventName: string, listener: (...args: any[]) => void): void;
}

type WalletEventProvider = EIP1193Provider & {
  on(eventName: string, listener: (...args: any[]) => void): void;
  removeListener(eventName: string, listener: (...args: any[]) => void): void;
};

function assertWalletEventSupport(
  provider: EIP1193Provider,
): asserts provider is WalletEventProvider {
  if (typeof provider.on !== 'function' || typeof provider.removeListener !== 'function') {
    throw new GuildPassError(
      'Wallet provider does not support event listeners',
      GuildPassErrorCode.NOT_IMPLEMENTED,
    );
  }
}

/**
 * Checks if an EIP-1193 compliant wallet provider is injected in the browser context
 * @returns boolean indicating if window.ethereum or a similar provider exists
 */
export function hasInjectedWallet(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  // Most EIP-1193 wallets inject themselves into window.ethereum
  return !!(window as any).ethereum;
}

/**
 * Requests the wallet connection and returns the active account addresses
 */
export async function connectWallet(provider: EIP1193Provider): Promise<string[]> {
  const accounts = await provider.request({ method: 'eth_requestAccounts' });
  return accounts || [];
}

/**
 * Retrieves the current connected hex chain ID from the wallet
 */
export async function getChainId(provider: EIP1193Provider): Promise<string> {
  return await provider.request({ method: 'eth_chainId' });
}

/**
 * Requests the wallet to switch to a different target blockchain network via hex chain ID
 */
export async function switchChain(provider: EIP1193Provider, chainId: string): Promise<void> {
  await provider.request({
    method: 'wallet_switchEthereumChain',
    params: [{ chainId }],
  });
}

/**
 * Subscribes to EIP-1193 `accountsChanged` events and returns an unsubscribe function.
 */
export function onAccountsChanged(
  provider: EIP1193Provider,
  callback: (accounts: string[]) => void,
): () => void {
  assertWalletEventSupport(provider);
  const listener = (accounts: string[]) => callback(accounts);
  provider.on('accountsChanged', listener);
  return () => provider.removeListener('accountsChanged', listener);
}

/**
 * Subscribes to EIP-1193 `chainChanged` events and returns an unsubscribe function.
 */
export function onChainChanged(
  provider: EIP1193Provider,
  callback: (chainIdHex: string) => void,
): () => void {
  assertWalletEventSupport(provider);
  const listener = (chainIdHex: string) => callback(chainIdHex);
  provider.on('chainChanged', listener);
  return () => provider.removeListener('chainChanged', listener);
}

import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { http } from 'wagmi';
import { defineChain } from 'viem';

export const oroTestnet = defineChain({
  id: 1336,
  name: 'Oro Testnet',
  nativeCurrency: { name: 'Kii', symbol: 'KII', decimals: 18 },
  rpcUrls: {
    default: { http: ['https://json-rpc.uno.sentry.testnet.v3.kiivalidator.com/'] },
  },
  blockExplorers: {
    default: { name: 'Oro Explorer', url: 'https://testnet.oro.kiivalidator.com' },
  },
  testnet: true,
});

export const config = getDefaultConfig({
  appName: 'Kii Vesting Portal',
  projectId: 'YOUR_PROJECT_ID',
  chains: [oroTestnet],
  transports: {
    [oroTestnet.id]: http(),
  },
  ssr: true,
});
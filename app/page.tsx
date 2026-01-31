'use client';

import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useState, useEffect } from 'react';
import { useWriteContract, useReadContract, useWaitForTransactionReceipt, useAccount } from 'wagmi';
import { formatEther, isAddress } from 'viem';

// --- Configuration ---
const FACTORY_ADDRESS = '0xBE25A344Be9f3Aa1BEfb22E843A16Ab1223Bb013';

// --- ABI Definitions ---
const FACTORY_ABI = [
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true, "internalType": "address", "name": "beneficiary", "type": "address" },
      { "indexed": true, "internalType": "address", "name": "vestingWallet", "type": "address" },
      { "indexed": false, "internalType": "uint64", "name": "startTimestamp", "type": "uint64" },
      { "indexed": false, "internalType": "uint64", "name": "durationSeconds", "type": "uint64" }
    ],
    "name": "VestingWalletCreated",
    "type": "event"
  },
  {
    "inputs": [
      { "internalType": "address", "name": "beneficiaryAddress", "type": "address" },
      { "internalType": "uint64", "name": "startTimestamp", "type": "uint64" },
      { "internalType": "uint64", "name": "durationSeconds", "type": "uint64" }
    ],
    "name": "createVestingWallet",
    "outputs": [{ "internalType": "address", "name": "", "type": "address" }],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "address", "name": "user", "type": "address" }],
    "name": "getUserVaults",
    "outputs": [{ "internalType": "address[]", "name": "", "type": "address[]" }],
    "stateMutability": "view",
    "type": "function"
  }
] as const;

const VESTING_WALLET_ABI = [
  {
    "inputs": [],
    "name": "releasable",
    "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "release",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "start",
    "outputs": [{ "internalType": "uint64", "name": "", "type": "uint64" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "duration",
    "outputs": [{ "internalType": "uint64", "name": "", "type": "uint64" }],
    "stateMutability": "view",
    "type": "function"
  }
] as const;

export default function Home() {
  const { address } = useAccount();
  const [activeTab, setActiveTab] = useState<'create' | 'claim'>('create');

  // --- 1. Create Vault Logic ---
  const [beneficiary, setBeneficiary] = useState('');
  const [duration, setDuration] = useState('');
  const [cliff, setCliff] = useState('');
  const [inputError, setInputError] = useState('');

  const { data: createHash, writeContract: deployVault, isPending: isDeploying } = useWriteContract();
  const { isLoading: isDeployConfirming, isSuccess: isDeploySuccess } = useWaitForTransactionReceipt({ hash: createHash });

  const validateInputs = () => {
    if (!isAddress(beneficiary)) return "Invalid Beneficiary Address";
    if (Number(duration) <= 0) return "Duration must be positive";
    if (Number(cliff) < 0) return "Cliff cannot be negative";
    return "";
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const error = validateInputs();
    if (error) { setInputError(error); return; }
    setInputError("");

    const startTime = Math.floor(Date.now() / 1000) + (Number(cliff) * 60);
    deployVault({
      address: FACTORY_ADDRESS,
      abi: FACTORY_ABI,
      functionName: 'createVestingWallet',
      args: [beneficiary as `0x${string}`, BigInt(startTime), BigInt(Number(duration) * 60)],
    });
  };

  useEffect(() => {
    if (isDeploySuccess) {
      refetchMyVaults();
      setBeneficiary(''); setDuration(''); setCliff('');
      setActiveTab('claim');
    }
  }, [isDeploySuccess]);

  // --- 2. Data Fetching Logic ---
  const [vaultAddress, setVaultAddress] = useState('');
  
  // A. My Vaults (Sidebar)
  const { data: myVaults, refetch: refetchMyVaults } = useReadContract({
    address: FACTORY_ADDRESS,
    abi: FACTORY_ABI,
    functionName: 'getUserVaults',
    args: [address as `0x${string}`],
    query: { enabled: !!address }
  });

  // B. Search Other Vaults (Finder)
  const [searchAddress, setSearchAddress] = useState('');
  const { data: foundVaults, refetch: searchVaults, isFetching: isSearching } = useReadContract({
    address: FACTORY_ADDRESS,
    abi: FACTORY_ABI,
    functionName: 'getUserVaults',
    args: [searchAddress as `0x${string}`],
    query: { enabled: false } // Manual trigger only
  });

  const handleSearch = () => {
    if(isAddress(searchAddress)) searchVaults();
  };

  // C. Active Vault Data (Management)
  const { data: releasableAmount, refetch: refetchReleasable } = useReadContract({
    address: vaultAddress as `0x${string}`,
    abi: VESTING_WALLET_ABI,
    functionName: 'releasable',
    query: { enabled: isAddress(vaultAddress) }
  });

  const { data: startTimestamp, refetch: refetchStart } = useReadContract({
    address: vaultAddress as `0x${string}`,
    abi: VESTING_WALLET_ABI,
    functionName: 'start',
    query: { enabled: isAddress(vaultAddress) }
  });

  const { data: durationSeconds, refetch: refetchDuration } = useReadContract({
    address: vaultAddress as `0x${string}`,
    abi: VESTING_WALLET_ABI,
    functionName: 'duration',
    query: { enabled: isAddress(vaultAddress) }
  });

  // --- Refresh Logic (Animation & Multi-fetch) ---
  const [isRefreshing, setIsRefreshing] = useState(false);
  const handleRefreshVault = async () => {
    if(!vaultAddress) return;
    setIsRefreshing(true);
    await Promise.all([
      refetchReleasable(),
      refetchStart(),
      refetchDuration()
    ]);
    setTimeout(() => setIsRefreshing(false), 800); 
  };

  const calculateProgress = () => {
    if (!startTimestamp || !durationSeconds) return 0;
    const now = Math.floor(Date.now() / 1000);
    const start = Number(startTimestamp);
    const dur = Number(durationSeconds);
    if (now < start) return 0;
    if (now >= start + dur) return 100;
    return ((now - start) / dur) * 100;
  };

  const { data: claimHash, writeContract: releaseTokens, isPending: isReleasing } = useWriteContract();
  const { isLoading: isClaimConfirming, isSuccess: isClaimSuccess } = useWaitForTransactionReceipt({ hash: claimHash });

  return (
    <main className="min-h-screen bg-[#0F172A] text-white font-sans selection:bg-yellow-500/30 pb-20">
      <nav className="border-b border-gray-800 bg-[#1E293B]/50 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            {/* UPDATED LOGO HERE */}
            <img 
              src="/logo.png" 
              alt="Kii Vesting Logo" 
              className="w-10 h-10 object-contain hover:scale-110 transition-transform" 
            />
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent">
                Kii Vesting Portal
              </h1>
              <p className="text-[10px] text-gray-400">Professional RWA Infrastructure</p>
            </div>
          </div>
          <ConnectButton showBalance={false} />
        </div>
      </nav>

      <div className="max-w-5xl mx-auto mt-10 px-4 grid grid-cols-1 md:grid-cols-12 gap-8">
        
        {/* Left Column (Width 7/12) */}
        <div className="md:col-span-7 space-y-6">
          <div className="flex bg-gray-800/50 p-1 rounded-xl border border-gray-700">
            <button onClick={() => setActiveTab('create')} className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all ${activeTab === 'create' ? 'bg-yellow-500 text-black' : 'text-gray-400 hover:text-white'}`}>Create Vault 🏗️</button>
            <button onClick={() => setActiveTab('claim')} className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all ${activeTab === 'claim' ? 'bg-yellow-500 text-black' : 'text-gray-400 hover:text-white'}`}>Manage & Claim 💰</button>
          </div>

          {activeTab === 'create' ? (
            <div className="bg-[#1E293B] p-8 rounded-2xl border border-gray-700 shadow-xl">
              <h2 className="text-lg font-semibold mb-4 text-white">Configure Vesting Schedule</h2>
              <form onSubmit={handleCreate} className="space-y-5">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">Beneficiary Address</label>
                  <input type="text" placeholder="0x..." className="w-full p-4 bg-[#0F172A] border border-gray-700 rounded-xl focus:border-yellow-500 outline-none font-mono text-sm" value={beneficiary} onChange={(e) => setBeneficiary(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">Duration (Minutes)</label>
                    <input type="number" placeholder="e.g. 60" className="w-full p-4 bg-[#0F172A] border border-gray-700 rounded-xl focus:border-yellow-500 outline-none font-mono text-sm" value={duration} onChange={(e) => setDuration(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">Cliff / Delay (Minutes)</label>
                    <input type="number" placeholder="e.g. 5" className="w-full p-4 bg-[#0F172A] border border-gray-700 rounded-xl focus:border-yellow-500 outline-none font-mono text-sm" value={cliff} onChange={(e) => setCliff(e.target.value)} />
                  </div>
                </div>
                {inputError && <p className="text-red-400 text-sm bg-red-900/20 p-2 rounded">{inputError}</p>}
                <button disabled={isDeploying || isDeployConfirming} type="submit" className="w-full py-4 rounded-xl font-bold text-black bg-gradient-to-r from-yellow-400 to-yellow-600 hover:from-yellow-300 hover:to-yellow-500 transition-all shadow-lg disabled:opacity-50">
                  {isDeploying ? 'Check Wallet...' : isDeployConfirming ? 'Deploying Vault...' : 'Deploy Vesting Vault 🚀'}
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-6">
              {/* 1. VAULT MANAGEMENT CARD */}
              <div className="bg-[#1E293B] p-8 rounded-2xl border border-gray-700 shadow-xl">
                <h2 className="text-lg font-semibold mb-4 text-white">Vault Management</h2>
                <div className="mb-6">
                  <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">Vault Address</label>
                  <div className="flex gap-2">
                    <input type="text" placeholder="Select from history or paste address..." className="w-full p-4 bg-[#0F172A] border border-gray-700 rounded-xl focus:border-yellow-500 outline-none font-mono text-sm" value={vaultAddress} onChange={(e) => setVaultAddress(e.target.value)} />
                    <button 
                      onClick={handleRefreshVault} 
                      className={`bg-gray-700 px-4 rounded-xl hover:bg-gray-600 transition-all ${isRefreshing ? 'animate-spin bg-yellow-500 text-black' : 'text-gray-300'}`}
                      title="Refresh Vault Data"
                    >
                      ↻
                    </button>
                  </div>
                </div>

                {vaultAddress && isAddress(vaultAddress) && startTimestamp && (
                   <div className="bg-[#0F172A] p-5 rounded-xl border border-gray-700 mb-6">
                     <div className="flex justify-between text-xs text-gray-400 mb-2">
                       <span>Vesting Progress</span>
                       <span>{calculateProgress().toFixed(1)}% Unlocked</span>
                     </div>
                     <div className="w-full bg-gray-700 rounded-full h-2.5 overflow-hidden">
                       <div className="bg-gradient-to-r from-green-400 to-green-600 h-2.5 rounded-full transition-all duration-1000" style={{ width: `${calculateProgress()}%` }}></div>
                     </div>
                     <p className="text-[10px] text-gray-500 mt-2 text-right">
                       {Number(startTimestamp) > (Date.now()/1000) 
                         ? `Starts in ${Math.floor((Number(startTimestamp) - Date.now()/1000)/60)} mins (Cliff)` 
                         : 'Vesting Active'}
                     </p>
                   </div>
                )}

                <div className="bg-[#0F172A] rounded-xl p-6 border border-gray-700 flex justify-between items-center mb-6">
                  <div>
                    <p className="text-gray-400 text-xs uppercase">Claimable Balance</p>
                    <p className="text-3xl font-bold text-white mt-1">
                      {releasableAmount ? Number(formatEther(releasableAmount)).toFixed(6) : '0.00'} <span className="text-yellow-500 text-sm">KII</span>
                    </p>
                  </div>
                  <button 
                    disabled={!releasableAmount || releasableAmount === BigInt(0) || isReleasing || isClaimConfirming}
                    onClick={() => releaseTokens({ address: vaultAddress as `0x${string}`, abi: VESTING_WALLET_ABI, functionName: 'release' })}
                    className="px-6 py-3 rounded-lg font-bold text-black bg-gradient-to-r from-green-400 to-green-600 hover:from-green-300 disabled:opacity-50 shadow-lg shadow-green-900/20"
                  >
                    {isReleasing ? 'Signing...' : isClaimConfirming ? 'Processing...' : '💸 Claim Now'}
                  </button>
                </div>
                {isClaimSuccess && <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg text-center text-green-400 text-sm">Success! Tokens claimed to beneficiary.</div>}
              </div>

              {/* 2. VAULT FINDER */}
              <div className="bg-[#1E293B] p-8 rounded-2xl border border-gray-700 shadow-xl relative overflow-hidden">
                 <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/10 rounded-full blur-3xl -mr-10 -mt-10"></div>
                 <h2 className="text-sm font-bold uppercase text-gray-400 mb-4 tracking-wider relative z-10">🔍 Search Other Wallets</h2>
                 
                 <div className="flex gap-2 mb-4 relative z-10">
                    <input 
                      type="text" 
                      placeholder="Enter Beneficiary Address..." 
                      className="w-full p-4 bg-[#0F172A] border border-gray-700 rounded-xl focus:border-blue-500 outline-none font-mono text-sm"
                      value={searchAddress}
                      onChange={(e) => setSearchAddress(e.target.value)}
                    />
                    <button 
                      onClick={handleSearch}
                      className="px-6 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold"
                    >
                      {isSearching ? '...' : 'Search'}
                    </button>
                 </div>

                 {foundVaults && foundVaults.length > 0 && (
                   <div className="space-y-2 relative z-10">
                     <p className="text-xs text-green-400 font-bold">Found {foundVaults.length} Vaults:</p>
                     <div className="max-h-32 overflow-y-auto custom-scrollbar space-y-2">
                       {[...foundVaults].reverse().map((vAddr, idx) => (
                         <div key={idx} className="flex justify-between items-center p-3 bg-[#0F172A] border border-gray-700 rounded-lg">
                           <span className="font-mono text-xs text-gray-300">{vAddr.slice(0,8)}...{vAddr.slice(-6)}</span>
                           <button onClick={() => { setVaultAddress(vAddr); window.scrollTo({top:0, behavior:'smooth'}) }} className="text-xs text-blue-400 hover:underline">Load</button>
                         </div>
                       ))}
                     </div>
                   </div>
                 )}
                 {foundVaults && foundVaults.length === 0 && searchAddress && !isSearching && (
                   <p className="text-xs text-gray-500 text-center">No vaults found for this address.</p>
                 )}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Sidebar */}
        <div className="md:col-span-5 space-y-4">
          <div className="bg-[#1E293B] rounded-2xl border border-gray-700 p-6 h-fit">
            <div className="flex justify-between items-center mb-4 border-b border-gray-700 pb-2">
                <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider">
                  My On-Chain Vaults {address && <span className="text-[10px] text-yellow-500">({address.slice(0,6)}...)</span>}
                </h3>
                <button onClick={() => refetchMyVaults()} className="text-[10px] text-blue-400 hover:underline">↻ Sync</button>
            </div>
            
            {!address ? (
              <p className="text-gray-500 text-sm text-center py-8">Connect Wallet to sync history.</p>
            ) : !myVaults || myVaults.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-8">No vaults found on-chain for this account.</p>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                {[...myVaults].reverse().map((vAddr, idx) => (
                  <div key={idx} onClick={() => { setVaultAddress(vAddr); setActiveTab('claim'); }} className="group p-3 rounded-xl bg-[#0F172A] border border-gray-700 hover:border-yellow-500/50 cursor-pointer transition-all hover:translate-x-1">
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-xs text-yellow-500 font-mono">Vault #{myVaults.length - idx}</span>
                      <span className="text-[10px] text-green-500 bg-green-900/20 px-1 rounded">Active</span>
                    </div>
                    <div className="text-xs text-gray-300 font-mono truncate mb-1" title={vAddr}>{vAddr}</div>
                    <div className="text-[10px] text-gray-500">Click to Manage &rarr;</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
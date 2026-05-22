import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { PET_CONTRACT_ADDRESS, PET_ABI } from '../config';

const STATUS = {
  AVAILABLE: 'Available',
  PENDING: 'Pending',
  ADOPTED: 'Adopted',
};

function PetAdoption() {
  const [account, setAccount] = useState('');
  const [contract, setContract] = useState(null);
  const [contractOwner, setContractOwner] = useState('');
  const [ownerError, setOwnerError] = useState('');
  const [pets, setPets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [txLoading, setTxLoading] = useState(null); // petId being acted on
  const [events, setEvents] = useState([]);

  // Add Pet form
  const [petName, setPetName] = useState('');
  const [petBreed, setPetBreed] = useState('');

  const isOwner = account && contractOwner && account.toLowerCase() === contractOwner.toLowerCase();

  const connectWallet = async () => {
    if (!window.ethereum) return alert('Please install MetaMask!');
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const instance = new ethers.Contract(PET_CONTRACT_ADDRESS, PET_ABI, signer);
      setAccount(accounts[0]);
      setContract(instance);
      let owner = '';
      try {
        owner = await instance.owner();
        setContractOwner(owner);
        setOwnerError('');
      } catch (ownerErr) {
        console.error('Failed to fetch owner:', ownerErr);
        setOwnerError('Could not fetch contract owner.');
      }
    } catch (err) {
      console.error('Wallet connection failed:', err);
    }
  };

  const fetchPets = async (c = contract) => {
    if (!c) return;
    setLoading(true);
    try {
      const count = await c.petCount();
      const fetched = [];
      for (let i = 1; i <= Number(count); i++) {
        const [name, breed, adopted, adopter] = await c.getPet(i);
        fetched.push({ id: i, name, breed, adopted, adopter });
      }
      setPets(fetched);
    } catch (err) {
      console.error('Fetch pets failed:', err);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (contract) fetchPets();
  }, [contract]);

  // Listen for on-chain events
  useEffect(() => {
    if (!contract) return;
    const onPetAdded = (id, name, breed) => {
      setEvents(prev => [{ type: 'PetAdded', msg: `🐾 Pet #${id} "${name}" (${breed}) added`, time: new Date().toLocaleTimeString() }, ...prev.slice(0, 9)]);
      fetchPets();
    };
    const onRequested = (id, user) => {
      setEvents(prev => [{ type: 'AdoptionRequested', msg: `📋 Adoption requested for Pet #${id} by ${fmt(user)}`, time: new Date().toLocaleTimeString() }, ...prev.slice(0, 9)]);
      fetchPets();
    };
    const onApproved = (id, user) => {
      setEvents(prev => [{ type: 'AdoptionApproved', msg: `✅ Pet #${id} approved for ${fmt(user)}`, time: new Date().toLocaleTimeString() }, ...prev.slice(0, 9)]);
      fetchPets();
    };
    contract.on('PetAdded', onPetAdded);
    contract.on('AdoptionRequested', onRequested);
    contract.on('AdoptionApproved', onApproved);
    return () => {
      contract.off('PetAdded', onPetAdded);
      contract.off('AdoptionRequested', onRequested);
      contract.off('AdoptionApproved', onApproved);
    };
  }, [contract]);

  const fmt = (addr) => addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : '';

  const handleAddPet = async (e) => {
    e.preventDefault();
    if (!contract) return alert('Connect wallet first!');
    if (!isOwner) return alert(`Only the contract owner can add pets.\n\nOwner: ${contractOwner}\nYour wallet: ${account}`);
    setTxLoading('add');
    try {
      const tx = await contract.addPet(petName, petBreed);
      await tx.wait();
      setPetName('');
      setPetBreed('');
      await fetchPets();
    } catch (err) {
      console.error(err);
      const reason = err?.reason || err?.data?.message || err?.message || 'Unknown error';
      alert(`Failed to add pet.\n\nReason: ${reason}`);
    }
    setTxLoading(null);
  };

  const handleRequest = async (id) => {
    if (!contract) return alert('Connect wallet first!');
    setTxLoading(id);
    try {
      const tx = await contract.requestAdoption(id);
      await tx.wait();
    } catch (err) {
      console.error(err);
      alert('Adoption request failed.');
    }
    setTxLoading(null);
  };

  const handleApprove = async (id) => {
    if (!contract) return alert('Connect wallet first!');
    setTxLoading(`approve-${id}`);
    try {
      const tx = await contract.approveAdoption(id);
      await tx.wait();
    } catch (err) {
      console.error(err);
      alert('Approval failed.');
    }
    setTxLoading(null);
  };

  const getPetStatus = (pet) => {
    if (pet.adopted) return STATUS.ADOPTED;
    if (pet.adopter !== ethers.ZeroAddress) return STATUS.PENDING;
    return STATUS.AVAILABLE;
  };

  const statusStyle = (status) => {
    if (status === STATUS.ADOPTED) return 'bg-emerald-100 text-emerald-700';
    if (status === STATUS.PENDING) return 'bg-amber-100 text-amber-700';
    return 'bg-sky-100 text-sky-700';
  };

  const eventColor = (type) => {
    if (type === 'PetAdded') return 'border-orange-400 bg-orange-50';
    if (type === 'AdoptionRequested') return 'border-amber-400 bg-amber-50';
    return 'border-emerald-400 bg-emerald-50';
  };

  const PET_EMOJIS = ['🐶', '🐱', '🐰', '🐹', '🦊', '🐻', '🐼', '🐨'];
  const petEmoji = (id) => PET_EMOJIS[(id - 1) % PET_EMOJIS.length];

  return (
    <div className="min-h-screen font-sans" style={{ background: 'linear-gradient(135deg, #fff7ed 0%, #fef3c7 50%, #fde8d8 100%)' }}>
      {/* Inline styles for custom animations */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
        body { font-family: 'Inter', sans-serif; }
        .pet-card:hover { transform: translateY(-4px); box-shadow: 0 20px 40px rgba(251,146,60,0.15); }
        .pet-card { transition: all 0.25s ease; }
        .btn-glow:hover { box-shadow: 0 0 20px rgba(251,146,60,0.5); }
        .scrollbar-thin::-webkit-scrollbar { width: 4px; }
        .scrollbar-thin::-webkit-scrollbar-thumb { background: #fbd38d; border-radius: 9999px; }
        .pulse-dot { animation: pulse 2s cubic-bezier(0.4,0,0.6,1) infinite; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
      `}</style>

      {/* Nav */}
      <nav style={{ background: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(251,146,60,0.2)' }} className="sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <a href="/" style={{ background: '#fff7ed', border: '1px solid #fed7aa' }} className="p-2 rounded-full hover:bg-orange-100 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-orange-500" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
              </svg>
            </a>
            <div className="flex items-center gap-2">
              <div style={{ background: 'linear-gradient(135deg, #f97316, #ea580c)' }} className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg text-xl">🐾</div>
              <div>
                <h1 className="text-xl font-extrabold" style={{ background: 'linear-gradient(90deg,#ea580c,#f97316)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>PawChain</h1>
                <p className="text-xs text-orange-400 font-medium">Decentralized Pet Adoption</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {isOwner && (
              <span style={{ background: 'linear-gradient(90deg,#f97316,#ea580c)', color: '#fff' }} className="text-xs font-bold px-3 py-1 rounded-full shadow">👑 Owner</span>
            )}
            {account ? (
              <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', color: '#c2410c' }} className="py-2 px-4 rounded-full font-medium flex items-center gap-2 text-sm">
                <span className="w-2 h-2 bg-green-500 rounded-full pulse-dot"></span>
                {fmt(account)}
              </div>
            ) : (
              <button
                onClick={connectWallet}
                className="btn-glow font-bold text-white py-2.5 px-6 rounded-full transition-all transform hover:scale-105 active:scale-95 shadow-lg text-sm"
                style={{ background: 'linear-gradient(135deg,#f97316,#ea580c)' }}
              >
                Connect Wallet
              </button>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-10">
        {/* Hero */}
        <div className="text-center mb-12">
          <div className="text-6xl mb-4">🐾</div>
          <h2 className="text-4xl md:text-5xl font-extrabold text-slate-800 mb-3">Find Your Forever Friend</h2>
          <p className="text-lg text-orange-700/70 max-w-xl mx-auto">
            Adopt a pet on-chain — transparent, trustless, and tail-waggingly easy.
          </p>
          {!account && (
            <button
              onClick={connectWallet}
              className="btn-glow mt-6 font-bold text-white py-3 px-8 rounded-full shadow-xl text-base transition-all hover:scale-105 active:scale-95"
              style={{ background: 'linear-gradient(135deg,#f97316,#ea580c)' }}
            >
              Connect Wallet to Begin
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Panel */}
          <div className="lg:col-span-4 space-y-6">
            {/* Add Pet Panel — always visible */}
            <div className="bg-white rounded-3xl p-6 shadow-xl border border-orange-100 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1.5" style={{ background: isOwner ? 'linear-gradient(90deg,#f97316,#fbbf24)' : 'linear-gradient(90deg,#cbd5e1,#e2e8f0)' }}></div>
              <h3 className="text-xl font-bold text-slate-800 mb-1 flex items-center gap-2">
                <span className="text-2xl">➕</span> Add New Pet
              </h3>
              {account && !isOwner && (
                <div className="mb-4 mt-2 text-xs bg-amber-50 border border-amber-200 text-amber-700 rounded-xl p-3 leading-relaxed">
                  <p className="font-bold mb-1">🔒 Owner only</p>
                  <p>Your wallet: <span className="font-mono">{fmt(account)}</span></p>
                  {contractOwner && <p>Contract owner: <span className="font-mono">{fmt(contractOwner)}</span></p>}
                  {ownerError && <p className="text-red-500 mt-1">{ownerError}</p>}
                  <p className="mt-1 text-amber-600">Switch MetaMask to the deployer wallet to add pets.</p>
                </div>
              )}
              {!account && (
                <p className="text-sm text-slate-400 mt-2 mb-4">Connect your wallet to continue.</p>
              )}
              <form onSubmit={handleAddPet} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">Pet Name</label>
                  <input
                    type="text"
                    value={petName}
                    onChange={e => setPetName(e.target.value)}
                    placeholder="e.g. Buddy"
                    required
                    disabled={!isOwner}
                    className="w-full px-4 py-3 rounded-xl border border-orange-100 bg-orange-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-300 transition-all text-slate-700 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">Breed</label>
                  <input
                    type="text"
                    value={petBreed}
                    onChange={e => setPetBreed(e.target.value)}
                    placeholder="e.g. Golden Retriever"
                    required
                    disabled={!isOwner}
                    className="w-full px-4 py-3 rounded-xl border border-orange-100 bg-orange-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-300 transition-all text-slate-700 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
                <button
                  type="submit"
                  disabled={txLoading === 'add' || !isOwner}
                  className="w-full py-3 rounded-xl font-bold text-white shadow-md transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                  style={{ background: (txLoading === 'add' || !isOwner) ? '#d1d5db' : 'linear-gradient(135deg,#f97316,#ea580c)' }}
                >
                  {txLoading === 'add' ? '⏳ Adding...' : isOwner ? '🐾 Add Pet to Shelter' : '🔒 Owner Only'}
                </button>
              </form>
            </div>

            {/* Contract Info */}
            <div className="bg-white rounded-3xl p-6 shadow-xl border border-orange-100">
              <h3 className="text-base font-bold text-slate-700 mb-4 flex items-center gap-2">
                <span>📋</span> Contract Info
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between items-center py-2 border-b border-orange-50">
                  <span className="text-slate-500 font-medium">Network</span>
                  <span className="font-bold text-orange-600">Sepolia Testnet</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-orange-50">
                  <span className="text-slate-500 font-medium">Contract</span>
                  <a
                    href={`https://sepolia.etherscan.io/address/${PET_CONTRACT_ADDRESS}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-xs text-orange-500 hover:text-orange-700 underline"
                  >
                    {fmt(PET_CONTRACT_ADDRESS)}
                  </a>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-orange-50">
                  <span className="text-slate-500 font-medium">Owner</span>
                  <span className="font-mono text-xs text-slate-600">{contractOwner ? fmt(contractOwner) : '—'}</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-slate-500 font-medium">Total Pets</span>
                  <span className="font-bold text-slate-800">{pets.length}</span>
                </div>
              </div>
            </div>

            {/* Live Events */}
            <div className="bg-white rounded-3xl p-6 shadow-xl border border-orange-100">
              <h3 className="text-base font-bold text-slate-700 mb-4 flex items-center gap-2">
                <span className="w-2 h-2 bg-orange-400 rounded-full pulse-dot"></span>
                Live Events
              </h3>
              {events.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-4">No events yet. Interact with the contract!</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto scrollbar-thin">
                  {events.map((ev, i) => (
                    <div key={i} className={`text-xs p-2.5 rounded-xl border-l-4 ${eventColor(ev.type)}`}>
                      <p className="font-medium text-slate-700">{ev.msg}</p>
                      <p className="text-slate-400 mt-0.5">{ev.time}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Pet Grid */}
          <div className="lg:col-span-8">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-2xl font-extrabold text-slate-800">🏠 Shelter Pets</h3>
              <button
                onClick={() => fetchPets()}
                disabled={!contract || loading}
                className="flex items-center gap-2 text-sm font-semibold text-orange-600 hover:text-orange-800 bg-orange-50 hover:bg-orange-100 border border-orange-200 px-4 py-2 rounded-full transition-all disabled:opacity-50"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh
              </button>
            </div>

            {!account ? (
              <div className="bg-white rounded-3xl border border-orange-100 shadow-xl flex flex-col items-center justify-center py-20 text-center">
                <div className="text-6xl mb-4">🔒</div>
                <p className="text-xl font-bold text-slate-700 mb-2">Connect Your Wallet</p>
                <p className="text-slate-400 text-sm">to browse and adopt pets</p>
              </div>
            ) : loading ? (
              <div className="bg-white rounded-3xl border border-orange-100 shadow-xl flex flex-col items-center justify-center py-20 text-center">
                <div className="text-5xl mb-4 animate-bounce">🐾</div>
                <p className="text-slate-500 font-medium">Loading pets from blockchain...</p>
              </div>
            ) : pets.length === 0 ? (
              <div className="bg-white rounded-3xl border border-orange-100 shadow-xl flex flex-col items-center justify-center py-20 text-center">
                <div className="text-6xl mb-4">🏚️</div>
                <p className="text-xl font-bold text-slate-700 mb-2">Shelter is empty!</p>
                <p className="text-slate-400 text-sm">{isOwner ? 'Add the first pet using the form.' : 'Check back soon.'}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {pets.map(pet => {
                  const status = getPetStatus(pet);
                  const isMyRequest = pet.adopter?.toLowerCase() === account?.toLowerCase();
                  const loadingThis = txLoading === pet.id || txLoading === `approve-${pet.id}`;

                  return (
                    <div key={pet.id} className="pet-card bg-white rounded-3xl border border-orange-100 shadow-lg overflow-hidden">
                      {/* Pet header */}
                      <div className="flex items-center justify-center py-8" style={{ background: 'linear-gradient(135deg,#fff7ed,#fde8d8)' }}>
                        <span className="text-6xl">{petEmoji(pet.id)}</span>
                      </div>
                      <div className="p-5">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h4 className="text-lg font-extrabold text-slate-800">{pet.name}</h4>
                            <p className="text-xs text-slate-500 font-medium">{pet.breed}</p>
                          </div>
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${statusStyle(status)}`}>{status}</span>
                        </div>

                        <div className="text-xs text-slate-500 mb-4 space-y-1">
                          <div className="flex justify-between">
                            <span>Pet ID</span>
                            <span className="font-mono font-semibold text-slate-700">#{pet.id}</span>
                          </div>
                          {pet.adopter !== ethers.ZeroAddress && (
                            <div className="flex justify-between">
                              <span>Requester</span>
                              <span className="font-mono font-semibold text-orange-600">
                                {isMyRequest ? 'You' : fmt(pet.adopter)}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Actions */}
                        {!pet.adopted && (
                          <div className="space-y-2">
                            {/* User: Request */}
                            {!isOwner && pet.adopter === ethers.ZeroAddress && (
                              <button
                                onClick={() => handleRequest(pet.id)}
                                disabled={loadingThis}
                                className="w-full py-2.5 rounded-xl font-bold text-white text-sm transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
                                style={{ background: loadingThis ? '#d1d5db' : 'linear-gradient(135deg,#f97316,#ea580c)' }}
                              >
                                {loadingThis ? '⏳ Processing...' : '🐾 Request Adoption'}
                              </button>
                            )}
                            {/* User: already requested */}
                            {!isOwner && isMyRequest && (
                              <div className="w-full py-2.5 rounded-xl font-bold text-amber-700 bg-amber-50 border border-amber-200 text-sm text-center">
                                ⏳ Your Request Pending
                              </div>
                            )}
                            {/* Owner: Approve */}
                            {isOwner && pet.adopter !== ethers.ZeroAddress && (
                              <button
                                onClick={() => handleApprove(pet.id)}
                                disabled={loadingThis}
                                className="w-full py-2.5 rounded-xl font-bold text-white text-sm transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
                                style={{ background: loadingThis ? '#d1d5db' : 'linear-gradient(135deg,#10b981,#059669)' }}
                              >
                                {loadingThis ? '⏳ Approving...' : '✅ Approve Adoption'}
                              </button>
                            )}
                            {isOwner && pet.adopter === ethers.ZeroAddress && (
                              <div className="w-full py-2.5 rounded-xl font-bold text-slate-400 bg-slate-50 border border-slate-100 text-sm text-center">
                                No Request Yet
                              </div>
                            )}
                          </div>
                        )}

                        {pet.adopted && (
                          <div className="w-full py-2.5 rounded-xl font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 text-sm text-center">
                            🏡 Happily Adopted
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default PetAdoption;

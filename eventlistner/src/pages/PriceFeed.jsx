import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { PRICE_CONTRACT_ADDRESS, PRICE_ABI } from '../config';

function PriceFeed() {
  const [account, setAccount] = useState('');
  const [contract, setContract] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPrice, setCurrentPrice] = useState(null);
  const [targetPrice, setTargetPrice] = useState('');
  const [alertActive, setAlertActive] = useState(false);
  const [alertTriggered, setAlertTriggered] = useState(false);

  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        setAccount(accounts[0]);
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const contractInstance = new ethers.Contract(PRICE_CONTRACT_ADDRESS, PRICE_ABI, signer);
        setContract(contractInstance);
      } catch (err) {
        console.error("Wallet connection failed:", err);
      }
    } else {
      alert('Please install MetaMask to use this dApp!');
    }
  };

  const fetchPriceAndLogs = async () => {
    if (contract) {
      try {
        // Fetch current price
        const price = await contract.getLatestPrice();
        setCurrentPrice(ethers.formatUnits(price, 8)); // Assuming standard 8 decimals for Chainlink feeds

        // Fetch past events
        const provider = contract.runner?.provider;
        if (!provider) return;

        // Note: Free RPC nodes limit how far back you can query. We'll grab latest 1000 blocks for demo
        const currentBlock = await provider.getBlockNumber();
        const startBlock = currentBlock - 5000;

        // Get Event Filters
        const increasedFilter = contract.filters.PriceIncreased();
        const decreasedFilter = contract.filters.PriceDecreased();

        // Query Logs
        const increasedLogs = await contract.queryFilter(increasedFilter, startBlock, "latest");
        const decreasedLogs = await contract.queryFilter(decreasedFilter, startBlock, "latest");

        // Format Logs
        const allLogs = [
          ...increasedLogs.map(log => ({
            type: 'INCREASED',
            txHash: log.transactionHash,
            blockNumber: log.blockNumber,
            prev: ethers.formatUnits(log.args[0], 8),
            current: ethers.formatUnits(log.args[1], 8)
          })),
          ...decreasedLogs.map(log => ({
            type: 'DECREASED',
            txHash: log.transactionHash,
            blockNumber: log.blockNumber,
            prev: ethers.formatUnits(log.args[0], 8),
            current: ethers.formatUnits(log.args[1], 8)
          }))
        ];

        // Sort dynamically newest first
        allLogs.sort((a, b) => b.blockNumber - a.blockNumber);
        setEvents(allLogs);

      } catch (err) {
        console.error("Failed to fetch price logs:", err);
      }
    }
  };

  useEffect(() => {
    fetchPriceAndLogs();

    // Setup Live Event Listeners
    if (contract) {
      console.log("Setting up listeners...");
      
      const handleIncrease = (prev, curr, eventLog) => {
        const newPrice = ethers.formatUnits(curr, 8);
        setEvents(current => [{
          type: 'INCREASED',
          txHash: eventLog.log.transactionHash,
          blockNumber: eventLog.log.blockNumber,
          prev: ethers.formatUnits(prev, 8),
          current: newPrice
        }, ...current]);
        setCurrentPrice(newPrice);
        checkPriceAlert(newPrice);
      };

      const handleDecrease = (prev, curr, eventLog) => {
        const newPrice = ethers.formatUnits(curr, 8);
        setEvents(current => [{
          type: 'DECREASED',
          txHash: eventLog.log.transactionHash,
          blockNumber: eventLog.log.blockNumber,
          prev: ethers.formatUnits(prev, 8),
          current: newPrice
        }, ...current]);
        setCurrentPrice(newPrice);
        checkPriceAlert(newPrice);
      };

      contract.on("PriceIncreased", handleIncrease);
      contract.on("PriceDecreased", handleDecrease);

      // Cleanup
      return () => {
        contract.off("PriceIncreased", handleIncrease);
        contract.off("PriceDecreased", handleDecrease);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contract]);

  const handleCheckMovement = async () => {
    if (!contract) return;
    setLoading(true);
    try {
      const tx = await contract.checkPriceMovement();
      await tx.wait(); // this will trigger the live event listeners automatically!
    } catch (err) {
      console.error("Detailed Error:", err);
      if (err.reason) {
        alert(`Error triggering movement check: ${err.reason}`);
      } else {
        alert("Error triggering movement check. Ensure you have enough gas and the price has actually changed.");
      }
    }
    setLoading(false);
  };

  const formatAddress = (addr) => `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;

  const checkPriceAlert = (price) => {
    if (alertActive && targetPrice && !alertTriggered) {
      const priceNum = parseFloat(price);
      const targetNum = parseFloat(targetPrice);
      if (priceNum >= targetNum) {
        setAlertTriggered(true);
        alert(`🎯 PRICE ALERT! Target $${targetNum.toLocaleString()} reached! Current: $${priceNum.toLocaleString()}`);
        if (Notification.permission === 'granted') {
          new Notification('🎯 Price Alert Triggered!', {
            body: `Target price of $${targetNum.toLocaleString()} reached! Current: $${priceNum.toLocaleString()}`,
            icon: '/vite.svg'
          });
        }
      }
    }
  };

  const setAlert = () => {
    if (!targetPrice || parseFloat(targetPrice) <= 0) {
      alert('Please enter a valid target price');
      return;
    }
    setAlertActive(true);
    setAlertTriggered(false);
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }
  };

  const clearAlert = () => {
    setAlertActive(false);
    setAlertTriggered(false);
    setTargetPrice('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 text-slate-100 font-sans">
      {/* Navigation */}
      <nav className="bg-slate-900/80 backdrop-blur-md sticky top-0 z-50 shadow-sm border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <a href="/" className="text-slate-400 hover:text-green-400 transition-colors p-2 bg-white/5 hover:bg-white/10 rounded-full">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
              </svg>
            </a>
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-emerald-500 text-white flex justify-center items-center rounded-xl shadow-lg shadow-emerald-500/30">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </div>
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-teal-300">
                Oracle Monitor
              </h1>
            </div>
          </div>
          <div>
            {account ? (
              <div className="bg-slate-800 border border-slate-700 text-emerald-400 py-2 px-4 rounded-full font-medium shadow-sm flex items-center gap-2">
                <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></div>
                {formatAddress(account)}
              </div>
            ) : (
              <button 
                onClick={connectWallet}
                className="bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 px-6 rounded-full font-semibold transition-all transform hover:scale-105 active:scale-95 shadow-lg shadow-emerald-600/30"
              >
                Connect Wallet
              </button>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-4xl md:text-5xl font-extrabold text-white mb-4 tracking-tight">
            Live <span className="text-emerald-400">Price Feed</span> Logs
          </h2>
          <p className="text-lg text-slate-400">
            Monitor on-chain oracle updates. Listen in real-time to PriceIncreased and PriceDecreased smart contract events.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Action Panel */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-3xl p-8 shadow-xl border border-white/10 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl -mr-10 -mt-10"></div>
              
              <h3 className="text-xl font-bold mb-2 text-slate-300">Latest Mined Price</h3>
              <div className="text-5xl font-extrabold text-white mb-8">
                {currentPrice ? `$${parseFloat(currentPrice).toFixed(2)}` : '---'}
              </div>
              
              <button 
                onClick={handleCheckMovement}
                disabled={loading || !account}
                className={`w-full py-4 rounded-xl font-bold text-white shadow-lg transition-all ${
                  loading || !account 
                    ? 'bg-slate-700 cursor-not-allowed shadow-none text-slate-400' 
                    : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 transform hover:-translate-y-0.5 active:translate-y-0 shadow-emerald-500/25'
                }`}
              >
                {loading ? 'Checking...' : !account ? 'Connect to Trigger' : 'Trigger Price Check'}
              </button>
              <p className="text-xs text-slate-500 text-center mt-4">
                Executes checkPriceMovement() transaction.
              </p>
            </div>
            
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-3xl p-6 shadow-xl border border-white/10">
              <h4 className="font-bold text-slate-300 mb-4 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                Price Alert
              </h4>
              
              {alertTriggered ? (
                <div className="bg-amber-500/20 border border-amber-500/50 rounded-xl p-4 mb-4 animate-pulse">
                  <div className="flex items-center gap-2 text-amber-400 font-bold mb-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
                    </svg>
                    🎯 Alert Triggered!
                  </div>
                  <p className="text-sm text-amber-300">Target ${parseFloat(targetPrice).toLocaleString()} reached!</p>
                </div>
              ) : alertActive ? (
                <div className="bg-emerald-500/20 border border-emerald-500/50 rounded-xl p-4 mb-4">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold mb-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                    Alert Active
                  </div>
                  <p className="text-sm text-emerald-300">Target: ${parseFloat(targetPrice).toLocaleString()}</p>
                  <p className="text-xs text-emerald-400 mt-1">Current: ${currentPrice ? parseFloat(currentPrice).toLocaleString() : '---'}</p>
                </div>
              ) : null}
              
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-slate-400 mb-2 block">Target Price (USD)</label>
                  <input 
                    type="number" 
                    step="1"
                    placeholder="e.g., 3500 or 95000"
                    value={targetPrice}
                    onChange={(e) => setTargetPrice(e.target.value)}
                    disabled={alertActive}
                    className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl text-white text-lg font-semibold placeholder-slate-500 focus:outline-none focus:border-amber-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
                
                {!alertActive ? (
                  <button 
                    onClick={setAlert}
                    disabled={!account}
                    className="w-full py-3 rounded-xl font-bold bg-amber-500 hover:bg-amber-600 text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Set Alert
                  </button>
                ) : (
                  <button 
                    onClick={clearAlert}
                    className="w-full py-3 rounded-xl font-bold bg-slate-700 hover:bg-slate-600 text-white transition-all"
                  >
                    Clear Alert
                  </button>
                )}
              </div>
              
              <p className="text-xs text-slate-500 mt-4">
                Get notified when price reaches your target.
              </p>
            </div>
            
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-3xl p-6 shadow-xl border border-white/10">
              <h4 className="font-bold text-slate-300 mb-4 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                Live Listeners Active
              </h4>
              <p className="text-sm text-slate-400 leading-relaxed">
                This dashboard is actively listening to the blockchain using ethers <strong>contract.on()</strong>. 
                New events will stream into the list automatically below without reloading the page.
              </p>
            </div>
          </div>

          {/* Events Log List */}
          <div className="lg:col-span-8">
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-3xl p-8 shadow-xl border border-white/10 min-h-[500px]">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-white flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                  </svg>
                  Price Event Logs
                </h3>
                <div className="text-sm font-medium text-emerald-400 bg-emerald-400/10 px-3 py-1 rounded-full">
                  {events.length} Events Synced
                </div>
              </div>

              {!account ? (
                <div className="flex flex-col items-center justify-center h-[350px] text-slate-500 text-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <p className="text-lg font-medium text-slate-400">Connect wallet to view events</p>
                </div>
              ) : events.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-[350px] text-slate-500 text-center">
                  <p className="text-lg font-medium text-slate-400">No events found in recent blocks</p>
                  <p className="text-sm mt-2">Trigger a price check to emit new events.</p>
                </div>
              ) : (
                <div className="space-y-4 max-h-[550px] overflow-y-auto pr-2 custom-scrollbar">
                  {events.map((evt, idx) => {
                    const isIncrease = evt.type === 'INCREASED';
                    
                    return (
                      <div 
                        key={evt.txHash + idx} 
                        className="p-5 rounded-2xl border border-white/5 bg-slate-900/50 hover:bg-slate-900 transition-colors"
                      >
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                              isIncrease ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                            }`}>
                              {isIncrease ? (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                                </svg>
                              ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0v-8m0 8l-8-8-4 4-6-6" />
                                </svg>
                              )}
                            </div>
                            <div>
                              <h4 className="font-bold text-lg text-white">
                                Price {isIncrease ? 'Increased' : 'Decreased'}
                              </h4>
                              <p className="text-xs text-slate-500 font-medium">
                                Block: <span className="text-slate-400">{evt.blockNumber}</span>
                              </p>
                            </div>
                          </div>
                          
                          <a target="_blank" rel="noreferrer" href={`https://sepolia.etherscan.io/tx/${evt.txHash}`} className="px-3 py-1 text-xs font-bold rounded-full bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-colors">
                            {formatAddress(evt.txHash)} ↗
                          </a>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 bg-slate-950/50 p-4 rounded-xl border border-white/5">
                          <div>
                            <div className="text-xs text-slate-500 mb-1">Previous Price</div>
                            <div className="text-slate-300 font-semibold text-lg line-through opacity-70">
                              ${parseFloat(evt.prev).toFixed(2)}
                            </div>
                          </div>
                          <div>
                            <div className="text-xs text-slate-500 mb-1">New Price</div>
                            <div className={`text-xl font-bold ${isIncrease ? 'text-emerald-400' : 'text-rose-400'}`}>
                              ${parseFloat(evt.current).toFixed(2)}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

        </div>
      </main>
      
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: #475569;
          border-radius: 20px;
        }
      `}} />
    </div>
  );
}

export default PriceFeed;
